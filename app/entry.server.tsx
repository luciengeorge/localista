import {RemixServer} from '@remix-run/react'
import {handleRequest, type EntryContext} from '@vercel/remix'
import {createSitemapGenerator} from 'remix-sitemap'
import {getEnv, init} from './utils/env.server'

export default async function (
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	remixContext: EntryContext,
) {
	init()
	global.ENV = getEnv()

	const {isSitemapUrl, sitemap} = createSitemapGenerator({
		siteUrl: 'https://localista.ai',
		generateRobotsTxt: true,
	})
	const remixServer = <RemixServer context={remixContext} url={request.url} />
	if (isSitemapUrl(request)) {
		// @ts-ignore
		return await sitemap(request, remixContext)
	}
	return handleRequest(
		request,
		responseStatusCode,
		responseHeaders,
		remixServer,
	)
}
