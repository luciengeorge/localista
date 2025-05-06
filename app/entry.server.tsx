/**
 * By default, Remix will handle generating the HTTP Response for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.server
 */
import {createReadableStreamFromReadable} from '@react-router/node'
import * as Sentry from '@sentry/react-router'
import {
	captureException,
	getMetaTagTransformer,
	wrapSentryHandleRequest,
} from '@sentry/react-router'
import chalk from 'chalk'
import crypto from 'crypto'
import {isbot} from 'isbot'
import {PassThrough} from 'node:stream'
import {styleText} from 'node:util'
import {renderToPipeableStream} from 'react-dom/server'
import type {
	ActionFunctionArgs,
	AppLoadContext,
	EntryContext,
	LoaderFunctionArgs,
} from 'react-router'
import {ServerRouter} from 'react-router'
import {createSitemapGenerator} from 'remix-sitemap'
import {NonceProvider} from './providers/nonce_provider.ts'
import {getEnv, init} from './utils/env.server.ts'

export function handleError(
	error: unknown,
	{request}: LoaderFunctionArgs | ActionFunctionArgs,
): void {
	// Skip capturing if the request is aborted as Remix docs suggest
	// Ref: https://remix.run/docs/en/main/file-conventions/entry.server#handleerror
	if (request.signal.aborted) {
		return
	}

	if (error instanceof Error) {
		console.error(styleText('red', String(error.stack)))
	} else {
		console.error(error)
	}

	if (process.env.NODE_ENV === 'production') {
		Sentry.captureException(error)
	}
}

export const streamTimeout = 10_000

init()
global.ENV = getEnv()

const {isSitemapUrl, sitemap} = createSitemapGenerator({
	siteUrl: 'https://localista.ai',
	generateRobotsTxt: true,
})

async function handleRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	reactRouterContext: EntryContext,
	loadContext: AppLoadContext,
) {
	if (isSitemapUrl(request)) {
		return await sitemap(
			request,
			reactRouterContext as unknown as Parameters<typeof sitemap>[1],
		)
	}
	const nonce = crypto.randomBytes(16).toString('hex')
	loadContext.cspNonce = nonce

	const isBot = isbot(request.headers.get('user-agent') || '')
	const readyOption = isBot ? 'onAllReady' : 'onShellReady'

	return new Promise((resolve, reject) => {
		let shellRendered = false
		const {pipe, abort} = renderToPipeableStream(
			<NonceProvider value={loadContext.cspNonce}>
				<ServerRouter
					context={reactRouterContext}
					url={request.url}
					nonce={loadContext.cspNonce}
				/>
			</NonceProvider>,
			{
				nonce: loadContext.cspNonce,
				[readyOption]() {
					shellRendered = true
					const body = new PassThrough()
					const stream = createReadableStreamFromReadable(body)

					responseHeaders.set('Content-Type', 'text/html')

					resolve(
						new Response(stream, {
							headers: responseHeaders,
							status: responseStatusCode,
						}),
					)

					pipe(getMetaTagTransformer(body))
				},
				onShellError(error: unknown) {
					reject(error)
				},
				onError(error: unknown) {
					responseStatusCode = 500
					// Log streaming rendering errors from inside the shell.  Don't log
					// errors encountered during initial shell rendering since they'll
					// reject and get logged in handleDocumentRequest.
					if (shellRendered) {
						captureException(error)
						console.error(chalk.red(error))
					}
				},
			},
		)

		setTimeout(abort, streamTimeout + 1_000)
	})
}

export default wrapSentryHandleRequest(handleRequest)
