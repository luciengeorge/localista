import {useLocation} from '@remix-run/react'
import {useEffect, useRef} from 'react'
import {
	isNewToPage,
	markPageVisit,
} from '~/utils/analytics/openpanel/openpanel-is-new.client'
import {op} from '~/utils/analytics/openpanel/openpanel.client'

export function useLogPageView() {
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

		const isNew = isNewToPage(path)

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

		const handleVisibilityChange = () => {
			const data = dataRef.current
			if (!data) return

			if (document.visibilityState === 'hidden' && !data.isHidden) {
				const delta = Date.now() - data.lastActiveTime
				data.totalDuration += delta
				console.log(`[PageView] Visibility hidden, adding duration: ${delta}`)
				data.isHidden = true
			} else if (document.visibilityState === 'visible') {
				data.lastActiveTime = Date.now()
				data.isHidden = false
				console.log(`[PageView] Visibility restored`)
			}
		}

		const trackPageView = () => {
			const data = dataRef.current
			if (!data) return console.log('[PageView] No data to track')

			if (data.hasTracked) {
				console.log('[PageView] Already tracked')
				return
			}

			if (!data.isHidden) {
				const delta = Date.now() - data.lastActiveTime
				data.totalDuration += delta
				console.log(`[PageView] Adding visible duration: ${delta}`)
			}

			console.log(
				`[PageView] Logging event: ${data.path}, duration: ${data.totalDuration}, isNew: ${data.isNew}`,
			)
			if (data.isNew) markPageVisit(data.path)
			op.track('page_view', {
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
				if (timeSinceStart < 200) {
					console.log(
						'[PageView] Skipping cleanup, mounted too briefly:',
						timeSinceStart,
					)
				} else {
					console.log('[PageView] Cleaning up, triggering track')
					trackPageView()
				}
			}

			window.removeEventListener('beforeunload', trackPageView)
			document.removeEventListener('visibilitychange', handleVisibilityChange)
		}
	}, [location.pathname])
}
