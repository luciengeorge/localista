import TickMarkIcon from "@/components/icons/tick-mark-icon";
import {Form} from '@/components/forms'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {ScrollArea} from '@/components/ui/scroll-area'
import {TextArea} from '@/components/ui/textarea'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {type action as EditNotesAction} from '@/routes/api+/guests+/$id+/notes'
import {type LoaderReturnType} from '@/routes/api+/guests+/$id+/route'
import {cn} from '@/utils/misc/misc'
import {LoaderCircle} from 'lucide-react'
import {useCallback, useRef, useState} from 'react'
import {useDebouncedCallback} from 'use-debounce'
import NoteTranscriber from './transcriber/index'

interface GuestNotesProps {
	guest: Extract<LoaderReturnType['data'], {status: 'success'}>['guest']
	isAdmin?: boolean
}

export function GuestSheetNotes({guest, isAdmin}: GuestNotesProps) {
	const {id: guestId, notes} = guest
	const textAreaRef = useRef<HTMLTextAreaElement | null>(null)
	const [focused, setFocused] = useState(false)
	const [editSubmitQueued, setEditSubmitQueued] = useState(false)
	const [lastSubmissionStatus, setLastSubmissionStatus] = useState<
		'success' | 'error' | null
	>(null)

	const editFetcher = useAsyncFetcher<typeof EditNotesAction>()
	const editFormRef = useRef<HTMLFormElement | null>(null)

	function onTranscriptionResult(transcription: string) {
		if (textAreaRef.current) {
			if (textAreaRef.current.value) {
				textAreaRef.current.value += transcription
			} else {
				textAreaRef.current.value = transcription.trim()
			}
			editSubmit()
		}
	}

	const editSubmit = useCallback(
		async function () {
			setEditSubmitQueued(false)
			if (editFetcher.state === 'idle' && editFormRef.current) {
				const data = await editFetcher.submit(editFormRef.current)
				if (data?.status === 'success') {
					setLastSubmissionStatus('success')
				} else {
					setLastSubmissionStatus('error')
				}
			}
		},
		[editFetcher],
	)

	const debouncedEditSubmit = useDebouncedCallback(editSubmit, 1000)

	return (
		<div className="w-full h-1/2 flex-grow">
			<Form
				ref={editFormRef}
				action={`/api/guests/${guestId}/notes`}
				method="POST"
				className="w-full h-full"
			>
				<ScrollArea
					scrollbarClassName="!pr-0 opacity-50"
					className={cn(
						'relative w-full h-full z-10 !pr-0 border rounded-md bg-accent',
						focused ? 'border-primary' : 'border-border',
					)}
					onClick={() => textAreaRef.current?.focus()}
				>
					<TextArea
						ref={textAreaRef}
						id={`${guestId}-note`}
						className="py-4 !shadow-none bg-transparent !border-transparent !ring-0 !outline-none focus:!outline-none focus:!ring-0 focus:!border-transparent !resize-none"
						name="body"
						placeholder="Add some notes here..."
						defaultValue={notes ?? ''}
						onFocus={() => setFocused(true)}
						onBlur={() => setFocused(false)}
						onChange={() => {
							setEditSubmitQueued(true)
							debouncedEditSubmit()
						}}
					/>

					<div className="absolute top-0 right-0 p-1 flex items-center gap-2">
						{editSubmitQueued || editFetcher.state === 'submitting' ? (
							<LoaderCircle className="size-5 bg-primary border border-secondary-200 rounded-full p-1 text-white animate-spin" />
						) : lastSubmissionStatus === 'success' ? (
							<TickMarkIcon className="size-6 p-1 bg-primary border border-secondary-200  rounded-full text-white" />
						) : lastSubmissionStatus === 'error' ? (
							<XMarkIcon className="size-6 p-1 bg-destructive border border-secondary-200  rounded-full text-white" />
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
				</ScrollArea>
			</Form>
		</div>
	)
}
