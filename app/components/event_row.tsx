import {type Event} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {Link} from '@remix-run/react'
import clsx from 'clsx'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {Badge} from './badge.tsx'
import {ConfirmDeleteDialog} from './confirm_delete_dialog.tsx'
import {ArrowExpandIcon} from './icons/arrow_expand_icon.tsx'
import {EditIcon} from './icons/edit_icon.tsx'
import {TrashIcon} from './icons/trash_icon.tsx'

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
		<tr key={event.id}>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6 lg:pl-8',
				)}
			>
				{event.title}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap hidden px-3 py-4 text-sm text-gray-500 lg:table-cell',
				)}
			>
				<Badge variant={event.draft ? 'default' : 'success'}>
					{event.draft ? 'Draft' : 'Live'}
				</Badge>
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				{startDate}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				{endDate}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				{event.timezone}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				{event.capacity}
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				<Badge variant={event.publicGuestList ? 'success' : 'default'}>
					{event.publicGuestList ? 'Yes' : 'No'}
				</Badge>
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'whitespace-nowrap px-3 py-4 text-sm text-gray-500',
				)}
			>
				<Badge variant={event.guestListApproval ? 'success' : 'default'}>
					{event.guestListApproval ? 'Yes' : 'No'}
				</Badge>
			</td>
			<td
				className={clsx(
					index !== total - 1 ? 'border-b border-gray-200' : '',
					'relative whitespace-nowrap py-4 pr-4 pl-3 text-right text-sm font-medium sm:pr-8 lg:pr-8 flex items-center justify-end gap-3',
				)}
			>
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
			</td>
		</tr>
	)
}
