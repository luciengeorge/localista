import {useLocation} from '@remix-run/react'
import {useEffect, useRef} from 'react'
import {
	isNewToPath,
	markPathVisit,
} from '~/utils/analytics/openpanel/is-new-to-path.client'
import {trackOpClientEvent} from '~/utils/analytics/openpanel/openpanel.client'

export function useLogPathView() {
	const location = useLocation()

	const dataRef = useRef<{
		startTime: number
		lastActiveTime: number
		totalDuration: number
		isHidden: boolean
		hasTracked: boolean
		path: string
		isNew: boolean
	} | null>(null)

	useEffect(() => {
		const path = location.pathname

		const isNew = isNewToPath(path)

		const now = Date.now()
		dataRef.current = {
			startTime: now,
			lastActiveTime: now,
			totalDuration: 0,
			isHidden: false,
			hasTracked: false,
			path,
			isNew,
		}

		function handleVisibilityChange() {
			const data = dataRef.current
			if (!data) return

			if (document.visibilityState === 'hidden' && !data.isHidden) {
				const delta = Date.now() - data.lastActiveTime
				data.totalDuration += delta
				data.isHidden = true
			} else if (document.visibilityState === 'visible') {
				data.lastActiveTime = Date.now()
				data.isHidden = false
			}
		}

		function trackPageView() {
			const data = dataRef.current

			if (!data || data.hasTracked) return

			if (!data.isHidden) {
				const delta = Date.now() - data.lastActiveTime
				data.totalDuration += delta
			}

			if (data.isNew) markPathVisit(data.path)
			trackOpClientEvent('page_view', {
				path: data.path,
				duration: data.totalDuration,
				isNew: data.isNew,
			})
			data.hasTracked = true
		}

		window.addEventListener('beforeunload', trackPageView)
		document.addEventListener('visibilitychange', handleVisibilityChange)

		return () => {
			const data = dataRef.current
			const now = Date.now()

			if (data && !data.hasTracked) {
				const timeSinceStart = now - data.startTime
				if (timeSinceStart > 200) {
					trackPageView()
				}
			}

			window.removeEventListener('beforeunload', trackPageView)
			document.removeEventListener('visibilitychange', handleVisibilityChange)
		}
	}, [location.pathname])
}
