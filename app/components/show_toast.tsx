import {useEffect} from 'react'
import {toast as showToast} from 'sonner'
import {type Toast} from '~/utils/cookies/toast.server.ts'

export function ShowToast({toast}: {toast: Toast}) {
	const {id, status, title, description} = toast
	useEffect(() => {
		if (showToast[status]) {
			showToast[status](title, {
				id,
				description,
			})
		} else {
			console.error(`Invalid toast status: ${status}`)
		}
	}, [id, description, title, status])
	return null
}
