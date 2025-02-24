import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as createEnrichedGuestAction} from '~/routes/api+/guests+/enrich-create'
import {type AIExtractFieldsSchema} from '~/utils/anthropic.server'
import {OCRTextScanner} from './ocr_text_scanner'

export type ParseTextMatch = z.infer<
	typeof AIExtractFieldsSchema
>['matches'][number]

interface CreateEnrichedGuestScannerProps {
	onMatches: (matches: ParseTextMatch[]) => void
}

export function CreateEnrichedGuestScanner({
	onMatches,
}: CreateEnrichedGuestScannerProps) {
	const createEnrichedGuestFetcher =
		useAsyncFetcher<typeof createEnrichedGuestAction>()
	const csrfToken = useAuthenticityToken()

	async function parseText(text: string) {
		if (createEnrichedGuestFetcher.state === 'idle') {
			const extractPromise = new Promise<string>(async (res, rej) => {
				const data = await createEnrichedGuestFetcher.submit(
					{text, csrf: csrfToken},
					{method: 'POST', action: '/api/contacts/extract-fields'},
				)
				if (data && data.status === 'success') {
					// TODO
				}
				rej('Something went wrong, please try again')
			}).catch()
			toast.promise(extractPromise, {
				loading: 'Enriching data...',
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
			description="Scan any text document to enrich guest profile from"
			onResult={parseText}
		/>
	)
}
