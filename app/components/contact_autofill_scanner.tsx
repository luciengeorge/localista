import pluralize from 'pluralize'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as extractFieldsAction} from '~/routes/api+/contacts+/extract-fields'
import {type JSON_SCHEMA as ExtractFieldsFromTextReturnSchema} from '~/utils/anthropic/requests/extract-fields-from-text.server'
import {OCRTextScanner} from './ocr_text_scanner'

export type ExtractFieldsMatch = z.infer<
	typeof ExtractFieldsFromTextReturnSchema
>['matches'][number]

interface ContactAutofillScannerProps {
	onMatches: (matches: ExtractFieldsMatch[]) => void
}

export function ContactAutofillScanner({
	onMatches,
}: ContactAutofillScannerProps) {
	const extractFieldsFetcher = useAsyncFetcher<typeof extractFieldsAction>()
	const csrfToken = useAuthenticityToken()

	async function extractFields(text: string) {
		if (extractFieldsFetcher.state === 'idle') {
			const extractPromise = new Promise<string>(async (res, rej) => {
				const data = await extractFieldsFetcher.submit(
					{text, csrf: csrfToken},
					{method: 'POST', action: '/api/contacts/extract-fields'},
				)
				if (data && data.status === 'success') {
					if (data.textQuality === 'good') {
						onMatches(data.matches)
						res(
							`Text processed successfully, ${data.matches.length} ${pluralize('field', data.matches.length)} found`,
						)
					} else {
						rej('Insufficient text/quality to process, please try again')
					}
				}
				rej('Something went wrong, please try again')
			}).catch()
			toast.promise(extractPromise, {
				loading: 'Processing document text...',
				success: msg => {
					return msg
				},
				error: msg => {
					return msg
				},
			})
			await extractPromise
		}
	}

	return (
		<OCRTextScanner
			description="Scan any text document to prefill contact information from"
			onResult={extractFields}
		/>
	)
}
