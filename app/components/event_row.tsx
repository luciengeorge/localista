import {type Event} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {Badge} from './badge.tsx'
import {ConfirmDeleteDialog} from './confirm_delete_dialog.tsx'
import {ArrowExpandIcon} from './icons/arrow_expand_icon.tsx'
import {EditIcon} from './icons/edit_icon.tsx'
import {TrashIcon} from './icons/trash_icon.tsx'
import {TableCell, TableRow} from './ui/table.tsx'

export function EventRow({
	event,
	index,
	total,
	setEventId,
}: {
	event: SerializeFrom<
		Omit<Event, 'createdAt' | 'updatedAt' | 'clientId' | 'additionalLink'>
	>
	index: number
	total: number
	setEventId: React.Dispatch<React.SetStateAction<string | null>>
}) {
	const startDate = toZonedTime(event.startDate, event.timezone).toLocaleString(
		'en-US',
		{
			month: 'long',
			day: '2-digit',
			year: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
		},
	)
	const endDate = toZonedTime(event.endDate, event.timezone).toLocaleString(
		'en-US',
		{
			month: 'long',
			day: '2-digit',
			year: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
		},
	)
	const [open, setOpen] = useState(false)

	return (
		<TableRow key={event.id}>
			<TableCell className="td">{event.title}</TableCell>
			<TableCell className="td">
				<Badge variant={event.draft ? 'default' : 'success'}>
					{event.draft ? 'Draft' : 'Live'}
				</Badge>
			</TableCell>
			<TableCell className="td">{startDate}</TableCell>
			<TableCell className="td">{endDate}</TableCell>
			<TableCell className="td">{event.timezone}</TableCell>
			<TableCell className="td">{event.capacity}</TableCell>
			<TableCell className="td">
				<Badge variant={event.publicGuestList ? 'success' : 'default'}>
					{event.publicGuestList ? 'Yes' : 'No'}
				</Badge>
			</TableCell>
			<TableCell className="td">
				<Badge variant={event.guestListApproval ? 'success' : 'default'}>
					{event.guestListApproval ? 'Yes' : 'No'}
				</Badge>
			</TableCell>
			<TableCell className="td">
				<div className="flex items-center justify-end gap-3">
					<button type="button" onClick={() => setEventId(event.id)}>
						<span className="sr-only">View</span>
						<ArrowExpandIcon className="size-5" />
					</button>
					<Link to={`./${event.id}/edit`}>
						<EditIcon className="size-5" />
						<span className="sr-only">Edit {event.title}</span>
					</Link>
					<button
						type="button"
						onClick={() => setOpen(true)}
						className="p-0 flex items-center justify-center text-destructive group focus:outline-none"
					>
						<TrashIcon className="size-5 group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</button>
					<ConfirmDeleteDialog
						id={event.id}
						open={open}
						setOpen={setOpen}
						resource="event"
					/>
				</div>
			</TableCell>
		</TableRow>
	)
}
