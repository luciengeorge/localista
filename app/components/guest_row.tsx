import {useState} from 'react'
import {type loader as guestsLoader} from '~/routes/events+/$eventId_+/guests'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {AlertCircleIcon} from './icons/alert_circle_icon'
import {CancelCircleIcon} from './icons/cancel_circle_icon'
import {CheckmarkCircleIcon} from './icons/checkmark_circle_icon'
import {ClockIcon} from './icons/clock_icon'
import {TrashIcon} from './icons/trash_icon'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {TableCell, TableRow} from './ui/table'

type LoaderReturnType = ReturnType<typeof guestsLoader>

export function GuestRow({
	guest,
}: {
	guest: Awaited<ReturnType<Awaited<LoaderReturnType>['json']>>['guests'][0]
}) {
	const [open, setOpen] = useState(false)
	const badgeVariant =
		guest.rsvp === 'PENDING'
			? 'default'
			: guest.rsvp === 'YES'
				? 'success'
				: guest.rsvp === 'MAYBE'
					? 'warning'
					: 'destructive'
	const Icon =
		guest.rsvp === 'PENDING'
			? ClockIcon
			: guest.rsvp === 'YES'
				? CheckmarkCircleIcon
				: guest.rsvp === 'MAYBE'
					? AlertCircleIcon
					: CancelCircleIcon

	return (
		<TableRow key={guest.id}>
			<TableCell className="td" data-label="Avatar" scope="row">
				<ContactAvatar contact={guest.contact} />
			</TableCell>
			<TableCell className="td !text-center" data-label="Name" scope="row">
				<span>
					{guest.contact.firstName} {guest.contact.lastName}
				</span>
			</TableCell>
			<TableCell className="td !text-center">
				<span>{guest.contact.email}</span>
			</TableCell>
			<TableCell className="td !text-center" data-label="RSVP" scope="row">
				<Badge variant={badgeVariant} className="gap-2">
					<Icon className="size-3" />
					{guest.rsvp}
				</Badge>
			</TableCell>
			<TableCell className="td !text-center">
				<Button
					type="button"
					variant="link"
					onClick={() => setOpen(true)}
					className="size-5 !p-0 items-center justify-center text-destructive group focus:outline-none"
				>
					<TrashIcon className="w-full h-full group-hover:text-red-700" />
					<span className="sr-only">Delete</span>
				</Button>
				<ConfirmDeleteDialog
					id={guest.id}
					open={open}
					setOpen={setOpen}
					resource="guest"
				/>
			</TableCell>
		</TableRow>
	)
}
