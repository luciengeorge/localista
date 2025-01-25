/**
 * By default, Remix will handle generating the HTTP Response for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.server
 */

import {setSessionData} from '@appsignal/nodejs'
import type {
	ActionFunctionArgs,
	AppLoadContext,
	EntryContext,
	LoaderFunctionArgs,
} from '@remix-run/node'
import {createReadableStreamFromReadable} from '@remix-run/node'
import {RemixServer} from '@remix-run/react'
import chalk from 'chalk'
import {isbot} from 'isbot'
import {PassThrough} from 'node:stream'
import {renderToPipeableStream} from 'react-dom/server'
import {IntlProvider} from 'react-intl'
import {createSitemapGenerator} from 'remix-sitemap'
import {NonceProvider} from './providers/nonce_provider.ts'
import {setAppsignalError} from './utils/appsignal.server.ts'
import {getUser} from './utils/auth.server.ts'
import {getClient} from './utils/client.server.ts'
import {getEnv, init} from './utils/env.server.ts'
import {getLocaleFromRequest} from './utils/misc'

// export const streamTimeout = 15_000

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

const ABORT_DELAY = 5_000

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
	remixContext: EntryContext,
	// This is ignored so we can keep it in the template for visibility.  Feel
	// free to delete this parameter in your app if you're not using it!
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	loadContext: AppLoadContext,
) {
	if (isSitemapUrl(request)) {
		// @ts-ignore
		return await sitemap(request, remixContext)
	}

	return isbot(request.headers.get('user-agent') || '')
		? handleBotRequest(
				request,
				responseStatusCode,
				responseHeaders,
				remixContext,
				loadContext,
			)
		: handleBrowserRequest(
				request,
				responseStatusCode,
				responseHeaders,
				remixContext,
				loadContext,
			)
}

async function handleBotRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	remixContext: EntryContext,
	loadContext: AppLoadContext,
) {
	const nonce = loadContext.cspNonce ? String(loadContext.cspNonce) : ''
	const locale = getLocaleFromRequest(request)
	return new Promise((resolve, reject) => {
		let shellRendered = false
		const {pipe, abort} = renderToPipeableStream(
			<NonceProvider value={nonce}>
				<IntlProvider locale={locale}>
					<RemixServer
						context={remixContext}
						url={request.url}
						abortDelay={ABORT_DELAY}
						nonce={nonce}
					/>
				</IntlProvider>
			</NonceProvider>,
			{
				nonce: nonce,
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

		setTimeout(abort, ABORT_DELAY)
	})
}

async function handleBrowserRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	remixContext: EntryContext,
	loadContext: AppLoadContext,
) {
	const nonce = loadContext.cspNonce ? String(loadContext.cspNonce) : ''
	const locale = getLocaleFromRequest(request)
	return new Promise((resolve, reject) => {
		let shellRendered = false
		const {pipe, abort} = renderToPipeableStream(
			<NonceProvider value={nonce}>
				<IntlProvider locale={locale}>
					<RemixServer
						context={remixContext}
						url={request.url}
						abortDelay={ABORT_DELAY}
						nonce={nonce}
					/>
				</IntlProvider>
			</NonceProvider>,
			{
				nonce: nonce,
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

		setTimeout(abort, ABORT_DELAY)
	})
}
