import {
	Cancel01Icon,
	QuoteDownIcon,
	QuoteUpIcon,
	Tick01Icon,
} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type action as CreateNoteAction} from '~/routes/api+/conversations+/$id.notes'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import NoteTranscriber from '../note_transcriber'
import {Spinner} from '../spinner'
import {Button} from '../ui/button'
import {Card} from '../ui/card'
import {Textarea} from '../ui/textarea'

type ConversationType = Extract<
	LoaderReturnType['data'],
	{status: 'success'}
>['guest']['conversations'][number]

export function NewNoteCard({conversation}: {conversation: ConversationType}) {
	const [, setRevalidateGuest] = useQueryState(
		'revalidateGuest',
		parseAsBoolean,
	)
	const [, setNoteCreateMode] = useQueryState('noteCreateMode')
	const textAreaRef = useRef<HTMLTextAreaElement>(null)

	const createFetcher = useFetcher<typeof CreateNoteAction>()
	const createFormRef = useRef<HTMLFormElement | null>(null)

	function createSubmit() {
		if (
			!conversation ||
			createFetcher.state !== 'idle' ||
			!createFormRef.current
		)
			return
		createFetcher.submit(createFormRef.current)
		setNoteCreateMode(null)
	}

	useEffect(() => {
		if (
			createFetcher.state === 'idle' &&
			createFetcher.data?.status === 'success'
		) {
			setRevalidateGuest(true)
		}
	}, [createFetcher, setRevalidateGuest])

	function onTranscriptionResult(transcription: string) {
		if (textAreaRef.current) {
			textAreaRef.current.value += ` ${transcription}`
		}
	}

	return (
		<createFetcher.Form
			ref={createFormRef}
			action={`/api/conversations/${conversation.id}/notes`}
			method="POST"
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input type="hidden" name="guestConversationId" value={conversation.id} />
			<Card className="relative flex flex-col gap-y-2 p-3 shadow-md shadow-primary/50">
				<div className="flex items-center justify-between w-full text-secondary">
					<p className="flex items-center gap-x-2">
						<span className="text-primary">New Note</span>
						<span className="text-secondary">
							<span className="hidden sm:inline">Conversation </span>
							<span>#{conversation.number}</span>
						</span>
					</p>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row items-end">
					<div className="relative w-full sm:w-fit sm:flex-grow">
						<QuoteUpIcon className="absolute z-1 top-0 left-1 size-12 text-gray-200" />
						<div className="relative">
							<div className="relative w-full z-10">
								<Textarea
									ref={textAreaRef}
									name="body"
									className="w-full bg-transparent py-4"
								/>
								<NoteTranscriber
									buttonClassName="absolute right-1 bottom-1"
									onResult={onTranscriptionResult}
								/>
							</div>
						</div>
						<QuoteDownIcon className="absolute z-1 bottom-0 right-1 size-12 text-gray-200" />
					</div>
					<div className="flex items-center gap-x-2">
						<Button
							type="button"
							variant="primary"
							className="flex items-center gap-x-2 w-fit"
							aria-label="Create note"
							disabled={createFetcher.state !== 'idle'}
							onClick={createSubmit}
						>
							{createFetcher.state === 'submitting' ? (
								<Spinner className="size-4" active={true} />
							) : (
								<Tick01Icon className="size-4" />
							)}
						</Button>
						<Button
							type="button"
							variant="destructive"
							className="flex items-center gap-x-2 w-fit"
							aria-label="Cancel note creation"
							onClick={() => setNoteCreateMode(null)}
						>
							<Cancel01Icon className="size-4" />
						</Button>
					</div>
				</div>
			</Card>
		</createFetcher.Form>
	)
}
