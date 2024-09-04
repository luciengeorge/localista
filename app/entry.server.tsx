/**
 * By default, Remix will handle generating the HTTP Response for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.server
 */

import type {AppLoadContext, EntryContext} from '@remix-run/node'
import {RemixServer} from '@remix-run/react'
import {createSitemapGenerator} from 'remix-sitemap'
import {getEnv, init} from './utils/env.server.ts'

import {handleRequest} from '@vercel/remix'

const ABORT_DELAY = 5_000

init()
global.ENV = getEnv()

const {isSitemapUrl, sitemap} = createSitemapGenerator({
	siteUrl: 'https://localista.ai',
	generateRobotsTxt: true,
})

export default async function (
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	remixContext: EntryContext,
	loadContext: AppLoadContext,
) {
	if (isSitemapUrl(request)) {
		// @ts-ignore
		return await sitemap(request, remixContext)
	}
	const nonce = loadContext.cspNonce ? String(loadContext.cspNonce) : ''
	const remixServer = (
		<RemixServer
			context={remixContext}
			url={request.url}
			abortDelay={ABORT_DELAY}
			nonce={nonce}
		/>
	)
	return handleRequest(
		request,
		responseStatusCode,
		responseHeaders,
		remixServer,
	)
}
