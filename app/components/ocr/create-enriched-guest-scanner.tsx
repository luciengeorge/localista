import {useNavigate} from '@remix-run/react'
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
	const navigate = useNavigate()

	const extractFieldsAndEnrich = useCallback(
		async function (base64ImageString: string) {
			if (fetcher.state !== 'idle') return

			const extractPromise = new Promise<string>(async (resolve, reject) => {
				const response = await fetcher.submit(
					{base64ImageString, csrf: csrfToken, eventId},
					{method: 'POST', action: '/api/contacts/extract-enrichment-fields'},
				)
				if (response && response.status === 'error') {
					reject(response.error || 'Something went wrong')
				} else if (response && response.status === 'success') {
					resolve('Guest scanned successfully')
					navigate(response.redirectTo)
				} else {
					reject('Something went wrong')
				}
			})

			toast.promise(extractPromise, {
				dismissible: true,
				loading: 'Scanning image...',
				success: (statusText: string) => statusText,
				error: (errorText: string) => errorText,
			})
		},
		[fetcher, csrfToken, eventId, navigate],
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
