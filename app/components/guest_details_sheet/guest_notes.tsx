import {type LoaderReturnType} from '~/routes/api+/guests+/$id'
import {ScrollArea} from '../ui/scroll-area'
import {NoteArea} from './note_area'

interface GuestNotesProps {
	guest: Extract<LoaderReturnType['data'], {status: 'success'}>['guest']
}

export function GuestNotes({guest}: GuestNotesProps) {
	return (
		<ScrollArea className="w-full h-1/2 flex-grow">
			<NoteArea guestId={guest.id} notes={guest.notes ?? undefined} />
		</ScrollArea>
	)
}
