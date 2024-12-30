import {type SubmissionResult} from '@conform-to/react'
import {data as remixData} from '@remix-run/node'
import {createToastHeaders} from './cookies/toast.server'
import {combineHeaders} from './misc'

export async function getData<ExtraData extends Record<string, any>>({
	status = 'success',
	error,
	result,
	toast,
	headers,
	statusCode,
	...data
}: {
	status?: 'success' | 'error'
	error?: unknown
	result?: SubmissionResult<string[]>
	toast?: {
		hidden?: boolean
		title?: string
		description?: string
	}
	headers?: Array<ResponseInit['headers'] | null>
	statusCode?: number
} & ExtraData) {
	const toastHeaders =
		!toast?.hidden && (status === 'error' || toast?.title || toast?.description)
			? await createToastHeaders({
					status,
					title: toast?.title,
					description: toast?.description
						? toast.description
						: status === 'success'
							? ''
							: 'An error has occurred',
				})
			: {}

	return remixData(
		{
			status,
			result,
			error:
				status === 'success' ? undefined : error || 'An error has occurred',
			...data,
		} as {
			status: 'success' | 'error'
			result?: SubmissionResult<string[]>
			error?: unknown
		} & ExtraData,
		{
			headers: headers
				? combineHeaders(...headers, toastHeaders)
				: toastHeaders,
			status: statusCode ? statusCode : status === 'success' ? 200 : 500,
		},
	)
}
