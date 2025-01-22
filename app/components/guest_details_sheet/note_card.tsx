import {
	Delete02Icon,
	PencilEdit02Icon,
	QuoteDownIcon,
	QuoteUpIcon,
	Tick01Icon,
} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {parseAsInteger, useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useDebouncedCallback} from 'use-debounce'
import {type action as EditNoteAction} from '~/routes/api+/conversations+/$id.notes.$noteId.edit'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import {cn, formatDateTime} from '~/utils/misc'
import {ConfirmDialog} from '../confirm_dialog'
import NoteTranscriber from '../note_transcriber'
import {Spinner} from '../spinner'
import {Button} from '../ui/button'
import {Card} from '../ui/card'
import {Textarea} from '../ui/textarea'

type NoteType = Extract<
	LoaderReturnType['data'],
	{status: 'success'}
>['guest']['conversations'][number]['notes'][number]

export function NoteCard({note}: {note: NoteType}) {
	const [highlightedConversation, setHighlightedConversation] = useQueryState(
		'highlightedConversation',
		parseAsInteger,
	)
	const highlighted = highlightedConversation === note.guestConversation.number
	const [editing, setEditing] = useState(false)
	const textAreaRef = useRef<HTMLTextAreaElement | null>(null)
	const [editSubmitQueued, setEditSubmitQueued] = useState(false)

	const editFetcher = useFetcher<typeof EditNoteAction>()
	const editFormRef = useRef<HTMLFormElement | null>(null)

	const deleteFetcher = useFetcher()
	const deleteFormRef = useRef<HTMLFormElement | null>(null)

	function onTranscriptionResult(transcription: string) {
		if (textAreaRef.current) {
			textAreaRef.current.value += ` ${transcription}`
			editSubmit()
		}
	}

	const editSubmit = useCallback(
		function () {
			setEditSubmitQueued(false)
			if (
				!note ||
				note.body === textAreaRef.current?.value ||
				editFetcher.state !== 'idle' ||
				!editFormRef.current
			)
				return
			editFetcher.submit(editFormRef.current)
		},
		[note, editFetcher],
	)

	const debouncedEditSubmit = useDebouncedCallback(editSubmit, 500)

	function deleteSubmit() {
		if (!note || deleteFetcher.state !== 'idle' || !deleteFormRef.current)
			return
		deleteFetcher.submit(deleteFormRef.current)
	}

	const stopEditingOnOutsideClick = useCallback(
		function (e: MouseEvent) {
			if (e.target) {
				const target = e.target as HTMLElement

				const isEditButton = target.closest(`#${note.id}-edit-button`)
				const isTextArea = target.closest(`#${note.id}-text-area`)
				const isTranscriber = target.closest(`.audio-transcriber`)

				if (!isEditButton && !isTextArea && !isTranscriber) {
					setEditing(false)
				}
			}
		},
		[note],
	)

	useEffect(() => {
		document.addEventListener('click', stopEditingOnOutsideClick)

		return () =>
			document.removeEventListener('click', stopEditingOnOutsideClick)
	}, [stopEditingOnOutsideClick])

	return (
		<>
			<deleteFetcher.Form
				ref={deleteFormRef}
				action={`/api/conversations/${note.guestConversation.id}/notes/${note.id}`}
				method="POST"
			>
				<AuthenticityTokenInput />
				<HoneypotInputs />
			</deleteFetcher.Form>
			<Card
				key={`note-${note.id}`}
				className={cn('relative flex flex-col gap-y-2 p-3', {
					'border animate-border-pulse': highlighted,
				})}
			>
				<div className="flex items-start sm:items-center justify-between w-full text-secondary">
					<p className="flex items-center gap-x-2">
						<span className="text-primary">
							{note.guestConversation.user.firstName +
								' ' +
								note.guestConversation.user.lastName}
						</span>
						<button
							className="text-secondary hover:text-primary focus:!outline-none"
							onClick={() =>
								setHighlightedConversation(note.guestConversation.number)
							}
						>
							<span className="sm:text-xs hidden sm:inline">Conversation </span>
							<span className="sm:text-xs">
								#{note.guestConversation.number}
							</span>
						</button>
					</p>
					<p className="flex flex-col items-end sm:flex-row sm:items-center gap-2 text-secondary">
						<span className="text-xs">
							{formatDateTime(note.createdAt, {compact: true})}
						</span>
						{note.updatedAt.getTime() !== note.createdAt.getTime() ? (
							<div className="flex items-center gap-x-1">
								<span className="hidden sm:block size-1 bg-secondary rounded-full" />
								<span className="text-xs">Edited</span>
							</div>
						) : null}
					</p>
				</div>
				<editFetcher.Form
					ref={editFormRef}
					action={`/api/conversations/${note.guestConversation.id}/notes/${note.id}/edit`}
					method="POST"
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<input type="hidden" name="noteId" value={note.id} />

					<div className="flex flex-col gap-2 sm:flex-row items-end">
						<div className="w-full sm:w-fit sm:flex-grow relative">
							<QuoteUpIcon className="absolute z-1 top-0 left-1 size-12 text-gray-100" />
							<div className="relative w-full z-10">
								<Textarea
									ref={textAreaRef}
									id={`${note.id}-text-area`}
									className="py-4 relative bg-transparent"
									data-locked={!editing}
									name="body"
									defaultValue={note.body}
									onChange={() => {
										setEditSubmitQueued(true)
										debouncedEditSubmit()
									}}
								/>
								<div className="absolute right-1 bottom-1 flex items-center gap-x-2">
									{editing ? (
										<>
											{editSubmitQueued ||
											editFetcher.state === 'submitting' ? (
												<Spinner
													className="size-6 bg-primary border border-secondary-200 rounded-full p-1 text-white"
													active={true}
												/>
											) : (
												<Tick01Icon className="size-6 p-1 bg-primary border border-secondary-200  rounded-full text-white" />
											)}
											<NoteTranscriber onResult={onTranscriptionResult} />
										</>
									) : null}
								</div>
							</div>
							<QuoteDownIcon className="absolute z-1 bottom-0 right-1 size-12 text-gray-100" />
						</div>
						<div className="flex items-center gap-x-2">
							<div id={`${note.id}-edit-button`}>
								<Button
									type="button"
									disabled={editing}
									variant="default"
									className="flex items-center gap-x-2 w-fit"
									aria-label="Edit note"
									onClick={() => {
										setEditing(true)
										if (!textAreaRef.current) return
										textAreaRef.current.focus()
										const length = textAreaRef.current.value.length
										textAreaRef.current.setSelectionRange(length, length)
									}}
								>
									<PencilEdit02Icon className="size-4" />
								</Button>
							</div>
							<ConfirmDialog
								title="Delete this Note?"
								description="Are you sure you want to delete this note? This action is
							permanent and cannot be undone."
								variant="destructive"
								onConfirm={deleteSubmit}
							>
								<Button
									type="button"
									disabled={editing}
									variant="destructive"
									className="flex items-center gap-x-2 w-fit bg-red-500"
									aria-label="Delete note"
								>
									<Delete02Icon className="size-4" />
								</Button>
							</ConfirmDialog>
						</div>
					</div>
				</editFetcher.Form>
			</Card>
		</>
	)
}
