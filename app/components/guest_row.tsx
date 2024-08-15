import {MinusIcon} from '@heroicons/react/24/outline'
import {Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {type loader as guestsLoader} from '~/routes/events+/$eventId+/guests'
import {ChannelForm} from './channel_form'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {AlertCircleIcon} from './icons/alert_circle_icon'
import {CancelCircleIcon} from './icons/cancel_circle_icon'
import {CheckmarkCircleIcon} from './icons/checkmark_circle_icon'
import {ClockIcon} from './icons/clock_icon'
import {TrashIcon} from './icons/trash_icon'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {TableCell, TableRow} from './ui/table'

type LoaderReturnType = ReturnType<typeof guestsLoader>

export function GuestRow({
	guest,
	selectedGuestIds,
	setSelectedGuestIds,
}: {
	guest: Awaited<ReturnType<Awaited<LoaderReturnType>['json']>>['guests'][0]
	selectedGuestIds: Set<string>
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
	const [open, setOpen] = useState(false)
	const contact = guest.contact

	const rsvpMapping = {
		PENDING: {
			Icon: ClockIcon,
			badgeVariant: 'default',
		},
		YES: {
			Icon: CheckmarkCircleIcon,
			badgeVariant: 'success',
		},
		MAYBE: {
			Icon: AlertCircleIcon,
			badgeVariant: 'warning',
		},
		NO: {
			Icon: CancelCircleIcon,
			badgeVariant: 'destructive',
		},
	} as const
	const {Icon, badgeVariant} = rsvpMapping[guest.rsvp]
	const phoneNumber = contact.phone ? (
		parsePhoneNumber(contact.phone)?.formatInternational()
	) : (
		<MinusIcon className="w-4 h-auto text-gray-500" />
	)

	const onChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			setSelectedGuestIds(prev => {
				const newIds = new Set(prev)
				e.target.checked ? newIds.add(guest.id) : newIds.delete(guest.id)
				return newIds
			})
		},
		[guest.id, setSelectedGuestIds],
	)

	return (
		<TableRow key={guest.id}>
			<TableCell className="td relative px-7 sm:w-12 sm:px-6" scope="row">
				{selectedGuestIds.has(guest.id) ? (
					<div className="absolute inset-y-0 left-0 w-0.5 bg-primary-600" />
				) : null}
				<label htmlFor="select" className="sr-only">
					select {capitalCase(`${contact.firstName} ${contact.lastName}`)}
				</label>
				<input
					id={`select-${guest.id}`}
					type="checkbox"
					className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
					value={guest.id}
					checked={selectedGuestIds.has(guest.id)}
					onChange={onChange}
					placeholder={`select guest`}
				/>
			</TableCell>
			<TableCell className="td" data-label="Avatar" scope="row">
				<ContactAvatar contact={contact} />
			</TableCell>
			<TableCell className="td" data-label="Channel">
				<ChannelForm contact={contact} />
			</TableCell>
			<TableCell
				className="td !text-center"
				data-label="First Name"
				scope="row"
			>
				<span>{contact.firstName}</span>
			</TableCell>
			<TableCell className="td !text-center" data-label="Last Name" scope="row">
				{contact.lastName}
			</TableCell>
			<TableCell className="td !text-center">
				<span>{contact.email}</span>
			</TableCell>
			<TableCell className="td !text-center">
				{contact.instagramHandle ? (
					<Link
						to={`https://instagram.com/${contact.instagramHandle?.startsWith('@') ? contact.instagramHandle.substring(1) : contact.instagramHandle}`}
						className={buttonVariants({variant: 'link', shape: 'sharp'})}
						target="_blank"
					>
						{contact.instagramHandle}
					</Link>
				) : (
					<MinusIcon className="w-4 h-auto text-gray-500" />
				)}
			</TableCell>
			<TableCell className="td !text-center">
				<span>{phoneNumber}</span>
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
