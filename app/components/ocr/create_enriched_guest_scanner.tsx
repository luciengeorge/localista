import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {toast} from 'sonner'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as extractEnrichmentFieldsAction} from '~/routes/api+/contacts+/extract-enrichment-fields'
import {DocumentScanner} from './document-scanner'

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
	const fetcher = useAsyncFetcher<typeof extractEnrichmentFieldsAction>()
	const csrfToken = useAuthenticityToken()

	const extractFieldsAndEnrich = useCallback(
		async function (base64ImageString: string) {
			if (fetcher.state !== 'idle') return

			const submission = fetcher.submit(
				{base64ImageString, csrf: csrfToken, eventId},
				{method: 'POST', action: '/api/contacts/extract-enrichment-fields'},
			)

			toast.promise(submission, {
				dismissible: true,
				loading: 'Scanning image...',
				error: 'Something went wrong, please try again',
				success: 'Guest scanned successfully',
			})
		},
		[fetcher, csrfToken, eventId],
	)

	return (
		<DocumentScanner
			open={open}
			setOpen={setOpen}
			onImageSubmit={extractFieldsAndEnrich}
			description="Scan any text document to create enriched guest profile"
			hideButton={true}
		/>
	)
}
