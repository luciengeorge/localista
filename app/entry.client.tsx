/**
 * By default, Remix will handle hydrating your app on the client for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.client
 */
import {RemixBrowser, useLocation, useMatches} from '@remix-run/react'
import * as Sentry from '@sentry/remix'
import posthog from 'posthog-js'
import {startTransition, StrictMode, useEffect} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {IntlProvider} from 'react-intl'

Sentry.init({
	dsn: 'https://e884c9ef529dc9c6e041a81ca5712bb4@o4507984947576832.ingest.de.sentry.io/4507984952229968',
	tracesSampleRate: 1,

	integrations: [
		Sentry.browserTracingIntegration({
			useEffect,
			useLocation,
			useMatches,
		}),
		Sentry.replayIntegration({
			maskAllText: true,
			blockAllMedia: true,
		}),
	],

	replaysOnErrorSampleRate: 1,
	replaysSessionSampleRate: 0.1,
})

function PosthogInit() {
	useEffect(() => {
		if (!window) return
		if (window.ENV?.MODE !== 'production') return

		posthog.init(window.ENV.POSTHGOG_PROJECT_ID, {
			api_host: 'https://eu.i.posthog.com',
			person_profiles: 'identified_only',
			capture_pageview: false,
		})
	}, [])

	return null
}

startTransition(() => {
	hydrateRoot(
		document,
		<StrictMode>
			<IntlProvider locale="en-US">
				<RemixBrowser />
				<PosthogInit />
			</IntlProvider>
		</StrictMode>,
	)
})
