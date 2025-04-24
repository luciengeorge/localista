import pluralize from 'pluralize'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {
	type ResponseDataSchema,
	type action as extractFieldsAction,
} from '~/routes/api+/contacts+/extract-fields'
import {DocumentScanner} from './document-scanner'

export type ExtractFieldsMatch = z.infer<
	typeof ResponseDataSchema
>['matches'][number]

interface ContactAutofillScannerProps {
	onMatches: (matches: ExtractFieldsMatch[]) => void
}

export function ContactAutofillScanner({
	onMatches,
}: ContactAutofillScannerProps) {
	const extractFieldsFetcher = useAsyncFetcher<typeof extractFieldsAction>()
	const csrfToken = useAuthenticityToken()

	async function extractFields(base64ImageString: string) {
		if (extractFieldsFetcher.state !== 'idle') return

		const extractPromise = new Promise<string>((res, rej) => {
			extractFieldsFetcher
				.submit(
					{base64ImageString, csrf: csrfToken},
					{method: 'POST', action: '/api/contacts/extract-fields'},
				)
				.then(resp => {
					if (resp && resp.status === 'success') {
						if (resp.data.textQuality === 'good') {
							onMatches(resp.data.matches)
							res(
								`Text processed successfully, ${resp.data.matches.length} ${pluralize('field', resp.data.matches.length)} found`,
							)
						} else {
							rej('Insufficient text/quality to process, please try again')
						}
					} else {
						rej('Something went wrong, please try again')
					}
				})
				.catch(() => rej('Something went wrong, please try again'))
		})

		toast.promise(extractPromise, {
			dismissible: true,
			loading: 'Scanning image...',
			success: (statusText: string) => statusText,
			error: (errorText: string) => errorText,
		})
	}

	return (
		<DocumentScanner
			description="Scan any text document to prefill contact information from"
			onImageSubmit={extractFields}
		/>
	)
}
