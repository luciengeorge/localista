/**
 * By default, Remix will handle generating the HTTP Response for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.server
 */

import {setSessionData} from '@appsignal/nodejs'
import {createReadableStreamFromReadable} from '@react-router/node'
import chalk from 'chalk'
import crypto from 'crypto'
import {isbot} from 'isbot'
import {PassThrough} from 'node:stream'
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
import {setAppsignalError} from './utils/analytics/appsignal.server.ts'
import {getUser} from './utils/auth/auth.server.ts'
import {getClient} from './utils/client/client.server.ts'
import {getEnv, init} from './utils/env.server.ts'

export async function handleError(
	error: unknown,
	{request}: LoaderFunctionArgs | ActionFunctionArgs,
) {
	if (!request.signal.aborted) {
		const user = await getUser(request)
		const client = await getClient(request)
		setSessionData({user, client})
		setAppsignalError?.(error)
		if (error instanceof Error) {
			if (process.env.NODE_ENV === 'production') {
				console.error(chalk.red(error.message))
			} else {
				console.error(chalk.red(error.stack))
			}
		} else {
			console.error(chalk.red(JSON.stringify(error, null, 2)))
		}
	}
}

export const streamTimeout = 10_000

init()
global.ENV = getEnv()

const {isSitemapUrl, sitemap} = createSitemapGenerator({
	siteUrl: 'https://localista.ai',
	generateRobotsTxt: true,
})

export default async function handleRequest(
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
	console.log({loadContext})

	return isbot(request.headers.get('user-agent') || '')
		? handleBotRequest(
				request,
				responseStatusCode,
				responseHeaders,
				reactRouterContext,
				loadContext,
			)
		: handleBrowserRequest(
				request,
				responseStatusCode,
				responseHeaders,
				reactRouterContext,
				loadContext,
			)
}

async function handleBotRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	reactRouterContext: EntryContext,
	loadContext: AppLoadContext,
) {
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
				onAllReady() {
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

					pipe(body)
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
						setAppsignalError?.(error)
						console.error(chalk.red(error))
					}
				},
			},
		)

		setTimeout(abort, streamTimeout + 1_000)
	})
}

async function handleBrowserRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	reactRouterContext: EntryContext,
	loadContext: AppLoadContext,
) {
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
				onShellReady() {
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

					pipe(body)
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
						setAppsignalError?.(error)
						console.error(chalk.red(error))
					}
				},
			},
		)

		setTimeout(abort, streamTimeout + 1_000)
	})
}
