import TickMarkIcon from '@/components/icons/tick-mark-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {type action as enrichmentAction} from '@/routes/events+/$id+/guests+/enrichments.$enrichmentId'
import {type EnrichmentFormSchema} from '@/utils/enrichment/schemas'
import {cn} from '@/utils/misc/misc'
import {type FieldMetadata, getTextareaProps} from '@conform-to/react'
import {LoaderCircle} from 'lucide-react'
import {useCallback, useRef, useState} from 'react'
import {useFetcher} from 'react-router'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import NoteTranscriber from '../guests/guest-sheet/notes/transcriber'
import {TextArea} from '../ui/textarea'

export function EnrichmentNotes({
	isAdmin,
	formRef,
	enrichmentId,
	fields,
	notes,
}: {
	isAdmin: boolean
	formRef: React.MutableRefObject<HTMLFormElement | null>
	enrichmentId: string
	fields: ReturnType<
		FieldMetadata<z.infer<typeof EnrichmentFormSchema>>['getFieldset']
	>
	notes: string | null
}) {
	const textAreaRef = useRef<HTMLTextAreaElement | null>(null)
	const fetcher = useFetcher<typeof enrichmentAction>({
		key: `enrichment-${enrichmentId}`,
	})
	const isPending = fetcher.state !== 'idle'
	const [focused, setFocused] = useState(false)
	const [editSubmitQueued, setEditSubmitQueued] = useState(false)
	const submit = useCallback(
		async function () {
			setEditSubmitQueued(false)
			fetcher.submit(formRef.current)
		},
		[fetcher, formRef],
	)
	const onTranscriptionResult = useCallback(
		(transcription: string) => {
			if (textAreaRef.current) {
				if (textAreaRef.current.value) {
					textAreaRef.current.value += transcription
				} else {
					textAreaRef.current.value = transcription.trim()
				}
				submit()
			}
		},
		[submit],
	)
	const debouncedEditSubmit = useDebouncedCallback(submit, 1000)

	return (
		<button
			type="button"
			className={cn(
				'relative w-full grow rounded-md border bg-accent',
				focused ? 'border-primary ring-primary' : 'border-border',
			)}
			onClick={() => textAreaRef.current?.focus()}
		>
			<TextArea
				ref={textAreaRef}
				{...getTextareaProps(fields.notes)}
				className="!resize-none !border-transparent bg-transparent py-4 !shadow-none !outline-none !ring-0 focus:!border-transparent focus:!outline-none focus:!ring-0"
				placeholder="Add some notes here..."
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				defaultValue={notes ?? ''}
				onChange={() => {
					setEditSubmitQueued(true)
					debouncedEditSubmit()
				}}
			/>

			<div className="absolute right-0 top-0 flex items-center gap-2 p-1">
				{editSubmitQueued || isPending ? (
					<LoaderCircle className="size-5 animate-spin rounded-full border border-secondary-200 bg-primary p-1 text-white" />
				) : fetcher.data?.status === 'success' ? (
					<TickMarkIcon className="size-6 rounded-full border border-secondary-200 bg-primary p-1 text-white" />
				) : fetcher.data?.status === 'error' ? (
					<XMarkIcon className="size-6 rounded-full border border-secondary-200 bg-destructive p-1 text-white" />
				) : null}
				<NoteTranscriber
					onResult={onTranscriptionResult}
					onClick={(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
						e.stopPropagation()
						textAreaRef.current?.blur()
					}}
					isAdmin={isAdmin}
				/>
			</div>
		</button>
	)
}
