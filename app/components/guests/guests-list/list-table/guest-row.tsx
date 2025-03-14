import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	AlertCircleIcon,
	ArrowExpandIcon,
	CancelCircleIcon,
	CheckmarkCircle01Icon,
	Clock01Icon,
	MinusSignIcon,
	PencilEdit02Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {useCallback, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {ContactAvatar} from '~/components/contact_avatar'
import {Badge} from '~/components/ui/badge'
import {Button, buttonVariants} from '~/components/ui/button'
import {TableCell, TableRow} from '~/components/ui/table'
import {type action as reviewGuestAction} from '~/routes/api+/guests+/$id+/review'
import {
	serialize,
	TabsSchema,
	type loader as guestsLoader,
	type LoaderReturnType,
} from '~/routes/events+/$id+/guests'
import {ReviewGuestSchema} from '~/utils/guests/schemas'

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
	const [query] = useQueryState('q')
	const fetcher = useFetcher<typeof reviewGuestAction>()
	const [form, fields] = useForm({
		id: `guest-${guest.id}-review`,
		constraint: getZodConstraint(ReviewGuestSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ReviewGuestSchema})
		},
	})
	const isPending = fetcher.state !== 'idle'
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
		parsePhoneNumber(contact.phone)?.formatInternational() || contact.phone
	) : (
		<MinusSignIcon className="w-4 mx-auto h-auto text-gray-500" />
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
			{tab === TabsSchema.Values.rejected ? null : (
				<TableCell className="td !text-center" data-label="RSVP" scope="row">
					<Badge variant={badgeVariant} className="gap-2">
						<Icon className="size-3" />
						{guest.rsvp}
					</Badge>
				</TableCell>
			)}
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
					<MinusSignIcon className="w-4 mx-auto h-auto text-gray-500" />
				)}
			</TableCell>
			<TableCell className="td !text-center">
				<span>{phoneNumber}</span>
			</TableCell>

			<TableCell className="td !text-center">
				<div className="flex items-center justify-end gap-3">
					{waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? (
						<fetcher.Form
							{...getFormProps(form)}
							method="post"
							action={`/api/guests/${guest.id}/review`}
							className="flex items-center gap-x-3"
						>
							<AuthenticityTokenInput />
							<HoneypotInputs />
							<Button
								type="submit"
								variant="default"
								size="xs"
								name={fields.reviewStatus.name}
								value="rejected"
								disabled={isPending}
							>
								Reject
							</Button>
							<Button
								type="submit"
								variant="success"
								size="xs"
								name={fields.reviewStatus.name}
								value="approved"
								disabled={isPending}
							>
								Approve
							</Button>
						</fetcher.Form>
					) : null}
					<Link
						to={`/events/${guest.eventId}/guests/${guest.id}${serialize({tab, detailsTab: waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null, q: query})}`}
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
						<UserMinus01Icon className="w-full h-full group-hover:text-destructive" />
						<span className="sr-only">Remove guest</span>
					</Button>
					<ConfirmDeleteDialog
						id={guest.id}
						open={open}
						setOpen={setOpen}
						title="Remove this guest?"
						description="Are you sure you want to remove this guest from the event? This action is permanent and cannot be undone."
						resource="guest"
						path={`/api/guests/${guest.id}`}
					/>
				</div>
			</TableCell>
		</TableRow>
	)
}
