import {useNavigate} from '@remix-run/react'
import {useCallback} from 'react'
import {type z} from 'zod'
import {type JsonSchema as ExtractFieldsFromTextReturnSchema} from '~/utils/anthropic/requests/extract-fields-from-text.server'
import {OCRTextScanner} from './ocr-text-scanner'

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
	// const createEnrichedGuestFetcher =
	// useAsyncFetcher<typeof createEnrichedGuestAction>()
	// const csrfToken = useAuthenticityToken()
	const navigate = useNavigate()
	const onResult = useCallback(
		(text: string) => {
			const searchParams = new URLSearchParams({
				text: encodeURIComponent(text),
			})
			navigate(`/events/${eventId}/guests/new?${searchParams.toString()}`)
		},
		[eventId, navigate],
	)

	// async function createEnrichedGuest(text: string) {
	// 	if (createEnrichedGuestFetcher.state === 'idle') {
	// 		const extractPromise = new Promise<string | null>(async (res, rej) => {
	// 			const data = await createEnrichedGuestFetcher.submit(
	// 				{text, eventId, csrf: csrfToken},
	// 				{method: 'POST', action: '/api/guests/enrich'},
	// 			)
	// 			if (data && data.status === 'success') {
	// 				res(data.guestId)
	// 			}
	// 			rej(null)
	// 		})
	// 		try {
	// 			toast.promise(extractPromise, {
	// 				dismissible: true,
	// 				loading: 'Enriching contact...',
	// 				success: guestId => {
	// 					if (guestId) navigate(`/events/${eventId}/guests/${guestId}`)
	// 					return 'Enriched guest profile created'
	// 				},
	// 				error: 'Something went wrong, please try again',
	// 				finally: () => setOpen(false),
	// 			})
	// 		} catch {
	// 			toast.error('Something went wrong, please try again')
	// 		}
	// 	}
	// }

	return (
		<OCRTextScanner
			open={open}
			setOpen={setOpen}
			onResult={onResult}
			description="Scan any text document to create enriched guest profile"
			hideButton={true}
		/>
	)
}
