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
