import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import {NoteArea} from './note_area'

interface GuestNotesProps {
	guest: Extract<LoaderReturnType['data'], {status: 'success'}>['guest']
}

export function GuestNotes({guest}: GuestNotesProps) {
	return (
		<div className="w-full h-1/2 flex-grow pb-10">
			<NoteArea guestId={guest.id} notes={guest.notes ?? undefined} />
		</div>
	)
}
