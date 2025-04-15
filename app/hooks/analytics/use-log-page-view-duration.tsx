import {useEffect} from 'react'
import {op} from '~/utils/analytics/openpanel/openpanel.client'

export function useLogPageViewDuration() {
	useEffect(() => {
		const startTime = Date.now()
		const path = window.location.pathname

		return () => {
			const duration = Date.now() - startTime
			if (duration < 1000) return
			op.track('page_duration', {
				path,
				duration,
			})
		}
	}, [])
}
