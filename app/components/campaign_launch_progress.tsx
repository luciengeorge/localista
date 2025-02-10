import {useNavigation, useSearchParams} from '@remix-run/react'
import {useRealtimeRun} from '@trigger.dev/react-hooks'
import {useEffect} from 'react'
import {toast} from 'sonner'

export function CampaignLaunchProgress({runId}: {runId: string}) {
	const {run, error} = useRealtimeRun(runId)
	const [, setSearchParams] = useSearchParams()
	const navigation = useNavigation()

	useEffect(() => {
		const promise = new Promise((resolve, reject) => {
			if (error) {
				return reject(error)
			}
			if (run?.status === 'COMPLETED') {
				return resolve(run.status)
			}

			if (
				run?.status === 'FAILED' ||
				run?.status === 'CANCELED' ||
				run?.status === 'CRASHED' ||
				run?.status === 'EXPIRED' ||
				run?.status === 'FROZEN' ||
				run?.status === 'INTERRUPTED' ||
				run?.status === 'SYSTEM_FAILURE' ||
				run?.status === 'TIMED_OUT'
			) {
				return reject(new Error('Something went wrong'))
			}
		})
		setTimeout(() => {
			toast.promise(promise, {
				id: runId,
				loading: "We're launching your campaign",
				success: () => {
					return 'Your campaign has been launched'
				},
				error: 'Something went wrong',
				position: 'bottom-right',
				onAutoClose: () => {
					setSearchParams(prev => {
						prev.delete('runId')
						prev.delete('accessToken')
						return prev
					})
				},
				onDismiss: () => {
					setSearchParams(prev => {
						prev.delete('runId')
						prev.delete('accessToken')
						return prev
					})
				},
			})
		}, 0)
	}, [error, run?.status, runId, setSearchParams])

	useEffect(() => {
		if (navigation.state !== 'idle') {
			toast.dismiss(runId)
		}
	}, [navigation.state, runId])

	return null
}
