/**
 * By default, Remix will handle hydrating your app on the client for you.
 * You are free to delete this file if you'd like to, but if you ever want it revealed again, you can run `npx remix reveal` ✨
 * For more information, see https://remix.run/file-conventions/entry.client
 */
import posthogClient from 'posthog-js'
import {startTransition, StrictMode, useEffect} from 'react'
import {hydrateRoot} from 'react-dom/client'
import {HydratedRouter} from 'react-router/dom'

function PosthogInit() {
	useEffect(() => {
		if (!window) return
		if (window.ENV?.MODE !== 'production') return

		posthogClient.init(window.ENV.POSTHOG_PROJECT_ID, {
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
			<HydratedRouter />
			<PosthogInit />
		</StrictMode>,
	)
})
