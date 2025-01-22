import {Cancel01Icon} from '@hugeicons/react'
import {parseAsBoolean, parseAsInteger, useQueryState} from 'nuqs'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import {ScrollArea} from '../ui/scroll-area'
import {NewNoteCard} from './new_note_card'
import {NoteCard} from './note_card'

interface GuestNotesProps {
	userActiveConversation:
		| Extract<
				LoaderReturnType['data'],
				{status: 'success'}
		  >['guest']['conversations'][number]
		| undefined
	allNotes: Extract<
		LoaderReturnType['data'],
		{status: 'success'}
	>['guest']['conversations'][number]['notes']
}

export function GuestNotes({
	userActiveConversation,
	allNotes,
}: GuestNotesProps) {
	const [, setCurrentTab] = useQueryState('detailsTab')
	const [noteCreateMode] = useQueryState('noteCreateMode', parseAsBoolean)
	const [highlightedConversation, setHighlightedConversation] = useQueryState(
		'highlightedConversation',
		parseAsInteger,
	)

	return (
		<>
			<ScrollArea className="w-full h-1/2 flex-grow">
				<div className="flex flex-col gap-y-2">
					{noteCreateMode ? (
						<NewNoteCard conversation={userActiveConversation!} />
					) : null}
					{highlightedConversation ? (
						<button
							type="button"
							aria-label={`Unhighlight conversation ${highlightedConversation}`}
							onClick={() => setHighlightedConversation(null)}
							className="flex items-center gap-x-1 mx-auto !outline-none"
						>
							<span className="text-xs text-primary">
								Conversation #{highlightedConversation} Highlighted
							</span>
							<Cancel01Icon className="size-4 text-primary" />
						</button>
					) : null}
					{allNotes.length > 0 ? (
						<>
							{allNotes.map(note => (
								<NoteCard key={`note-${note.id}`} note={note} />
							))}
						</>
					) : !noteCreateMode ? (
						<div>
							<p className="text-center">No notes found</p>
							<p className="text-center text-xs font-light text-secondary mb-4">
								add notes to a{' '}
								<button
									type="button"
									className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
									onClick={() => setCurrentTab('conversations')}
								>
									conversation
								</button>{' '}
								to see them here
							</p>
						</div>
					) : null}
				</div>
			</ScrollArea>
		</>
	)
}
