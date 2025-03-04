import {useNavigate} from '@remix-run/react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {type z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as createEnrichedGuestAction} from '~/routes/api+/guests+/enrich-create'
import {type JSON_SCHEMA as ExtractFieldsFromTextReturnSchema} from '~/utils/anthropic/requests/extract-fields-from-text.server'
import {OCRTextScanner} from './ocr_text_scanner'

export type ParseTextMatch = z.infer<
	typeof ExtractFieldsFromTextReturnSchema
>['matches'][number]

interface CreateEnrichedGuestScannerProps {
	eventId: string
	open: boolean
	setOpen: (open: boolean) => void
}

export function CreateEnrichedGuestScanner({
	eventId,
	open,
	setOpen,
}: CreateEnrichedGuestScannerProps) {
	const createEnrichedGuestFetcher =
		useAsyncFetcher<typeof createEnrichedGuestAction>()
	const csrfToken = useAuthenticityToken()
	const navigate = useNavigate()

	async function createEnrichedGuest(text: string) {
		if (createEnrichedGuestFetcher.state === 'idle') {
			const extractPromise = new Promise<string | null>(async (res, rej) => {
				const data = await createEnrichedGuestFetcher.submit(
					{text, eventId, csrf: csrfToken},
					{method: 'POST', action: '/api/guests/enrich-create'},
				)
				if (data && data.status === 'success') {
					res(data.guestId)
				}
				rej(null)
			}).catch()

			toast.promise(extractPromise, {
				loading: 'Enriching data...',
				success: 'Enriched guest profile created',
				error: 'Something went wrong, please try again',
			})
			const guestId = await extractPromise
			if (guestId) navigate(`/events/${eventId}/guests/${guestId}`)
		}
	}

	return (
		<OCRTextScanner
			open={open}
			setOpen={setOpen}
			description="Scan any text document to create enriched guest profile"
			onResult={createEnrichedGuest}
			hideButton={true}
		/>
	)
}
