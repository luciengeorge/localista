import {type SubmissionResult} from '@conform-to/react'
import {data} from '@remix-run/node'
import {createToastHeaders} from './cookies/toast.server'
import {combineHeaders} from './misc'

export async function getData({
	status = 'success',
	error,
	result,
	toast,
	headers,
	statusCode,
}: {
	status?: 'success' | 'error'
	error?: unknown
	result?: string | string[] | SubmissionResult<string[]>
	toast?: {
		hidden?: boolean
		title?: string
		description?: string
	}
	headers?: Array<ResponseInit['headers'] | null>
	statusCode?: number
}) {
	const toastHeaders =
		!toast?.hidden && (status === 'error' || toast?.title || toast?.description)
			? await createToastHeaders({
					status,
					title: toast?.title,
					description: toast?.description
						? toast.description
						: status === 'success'
							? ''
							: 'An error as occured',
				})
			: {}

	return data(
		{
			status: 'error',
			result: result || 'An error as occured',
			error: status === 'success' ? undefined : error || 'An error as occured',
		},
		{
			headers: headers
				? combineHeaders(...headers, toastHeaders)
				: toastHeaders,
			status: statusCode ? statusCode : status === 'success' ? 200 : 500,
		},
	)
}
