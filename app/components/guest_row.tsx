import {
	AlertCircleIcon,
	ArrowExpandIcon,
	CancelCircleIcon,
	CheckmarkCircle01Icon,
	Clock01Icon,
	MailRemove02Icon,
	MinusSignIcon,
	PencilEdit02Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {Link, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {
	serialize,
	TabsSchema,
	type loader as guestsLoader,
	type LoaderReturnType,
} from '~/routes/events+/$id+/guests'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {ContactAvatar} from './contact_avatar'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {TableCell, TableRow} from './ui/table'

export function GuestRow({
	guest,
	selectedGuestIds,
	setSelectedGuestIds,
	waitlistEnabled,
}: {
	guest: LoaderReturnType['guests'][number]
	selectedGuestIds: string[]
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
	waitlistEnabled: boolean
}) {
	const {event} = useLoaderData<typeof guestsLoader>()
	const [open, setOpen] = useState(false)
	const contact = guest.contact
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})
	const rsvpMapping = {
		PENDING: {
			Icon: Clock01Icon,
			badgeVariant: 'default',
		},
		YES: {
			Icon: CheckmarkCircle01Icon,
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
		<MinusSignIcon className="w-4 h-auto text-gray-500" />
	)

	const onChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			setSelectedGuestIds(prev => {
				if (e.target.checked) {
					return [...prev, guest.id]
				}
				return prev.filter(id => id !== guest.id)
			})
		},
		[guest.id, setSelectedGuestIds],
	)

	return (
		<TableRow key={guest.id}>
			{event.campaignSentAt ? null : (
				<TableCell className="td relative px-7 sm:w-12 sm:px-6" scope="row">
					{selectedGuestIds.includes(guest.id) ? (
						<div className="absolute inset-y-0 left-0 w-0.5 bg-primary" />
					) : null}
					<label htmlFor="select" className="sr-only">
						select {capitalCase(`${contact.firstName} ${contact.lastName}`)}
					</label>
					<input
						id={`select-${guest.id}`}
						type="checkbox"
						className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
						value={guest.id}
						checked={selectedGuestIds.includes(guest.id)}
						onChange={onChange}
						placeholder={`select guest`}
					/>
				</TableCell>
			)}
			<TableCell className="td" data-label="Avatar" scope="row">
				<ContactAvatar contact={contact} />
			</TableCell>
			<TableCell className="td !text-center" data-label="RSVP" scope="row">
				<Badge variant={badgeVariant} className="gap-2">
					<Icon className="size-3" />
					{guest.rsvp}
				</Badge>
			</TableCell>
			<TableCell className="td font-heading" data-label="Channel">
				{guest.channel}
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
					<MinusSignIcon className="w-4 h-auto text-gray-500" />
				)}
			</TableCell>
			<TableCell className="td !text-center">
				<span>{phoneNumber}</span>
			</TableCell>

			<TableCell className="td !text-center">
				<div className="flex items-center justify-end gap-3">
					<Link
						to={`/events/${guest.eventId}/guests/${guest.id}${serialize({tab, detailsTab: waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null})}`}
						prefetch="intent"
						preventScrollReset
					>
						<span className="sr-only">view guest details</span>
						<ArrowExpandIcon className="size-5" />
					</Link>
					<Link
						to={`/events/${guest.eventId}/guests/${guest.id}/edit${serialize({tab})}`}
						prefetch="intent"
						preventScrollReset
					>
						<PencilEdit02Icon className="size-5" />
						<span className="sr-only">Edit guest</span>
					</Link>
					<Button
						type="button"
						variant="link"
						onClick={() => setOpen(true)}
						className="size-5 !p-0 items-center justify-center text-destructive group focus:outline-none"
					>
						<MailRemove02Icon className="w-full h-full group-hover:text-red-700" />
						<span className="sr-only">Delete</span>
					</Button>
					<ConfirmDeleteDialog
						id={guest.id}
						open={open}
						setOpen={setOpen}
						resource="guest"
						path={`/api/guests/${guest.id}`}
					/>
				</div>
			</TableCell>
		</TableRow>
	)
}
