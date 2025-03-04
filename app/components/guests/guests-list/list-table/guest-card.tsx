import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ContactLeadType, ReviewStatus, Rsvp} from '@prisma/client'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {Card} from '~/components/ui/card'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as reviewGuestAction} from '~/routes/api+/guests+/$id+/review'
import {serialize, type LoaderReturnType} from '~/routes/events+/$id+/guests'
import {ReviewGuestSchema} from '~/utils/guests/schemas'
import {cn} from '~/utils/misc'
import {ContactAvatar} from '../../../contact_avatar'
import {CloudIcon} from '../../../icons/cloud-icon'
import {FlameIcon} from '../../../icons/flame-icon'
import {Spinner} from '../../../spinner'
import {Badge} from '../../../ui/badge'
import {Button} from '../../../ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../../ui/tooltip'

export function GuestCard({
	guest,
	waitlistEnabled,
}: {
	guest: Awaited<LoaderReturnType['guests']>[number]
	waitlistEnabled: boolean
}) {
	const isMobile = useIsMobile()
	const checkedIn = Boolean(
		guest.eventCheckIns.find(
			checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
		),
	)
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')
	const checkedOut = Boolean(
		guest.eventCheckIns.length > 0 &&
			guest.eventCheckIns.every(
				checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
			),
	)
	const fetcher = useFetcher<typeof reviewGuestAction>()
	const [form, fields] = useForm({
		id: `guest-${guest.id}-review`,
		constraint: getZodConstraint(ReviewGuestSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ReviewGuestSchema})
		},
	})
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	const guestContactLeadType = guest.contact.leadType

	return (
		<Card
			key={`guest-${guest.id}`}
			className={cn(
				'cursor-pointer hover:ring-1 hover:border-border hover:ring-border transition-all relative',
				{'bg-white': isMobile},
			)}
		>
			<Link
				to={`/events/${guest.eventId}/guests/${guest.id}${serialize({tab, q: query, detailsTab: waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null})}`}
				prefetch="intent"
				className="flex flex-col gap-y-2 p-3"
				preventScrollReset
			>
				<div className="flex items-center gap-x-2">
					<ContactAvatar
						contact={guest.contact}
						className="text-foreground border"
						fallbackClassName="bg-secondary-100"
					/>
					<p className="text-lg text-foreground">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
				</div>
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-x-2 overflow-x-scroll scrollbar-none">
						{guest.reviewStatus === ReviewStatus.PENDING && waitlistEnabled ? (
							<Badge>On Waitlist</Badge>
						) : guest.rsvp === Rsvp.YES ? (
							<Badge variant="success">Going</Badge>
						) : guest.rsvp === Rsvp.MAYBE ? (
							<Badge variant="warning">Maybe</Badge>
						) : guest.rsvp === Rsvp.NO ? (
							<Badge variant="destructive">Not Going</Badge>
						) : (
							<Badge>Invited</Badge>
						)}
						{checkedIn ? (
							<Badge>Checked-In</Badge>
						) : checkedOut ? (
							<Badge>Checked-Out</Badge>
						) : null}
						{guest.contact.crmProvider ? (
							<Badge variant="default">
								{guest.contact.crmProvider.toLowerCase()}
							</Badge>
						) : null}
					</div>
					{guestContactLeadType ? (
						<Tooltip>
							<TooltipTrigger asChild>
								<div className="relative flex flex-col justify-end border bg-accent rounded-md size-6">
									{guestContactLeadType === ContactLeadType.HOT ? (
										<FlameIcon className="absolute-center shrink-0 h-full" />
									) : (
										<CloudIcon className="absolute-center shrink-0 h-full" />
									)}
								</div>
							</TooltipTrigger>
							<TooltipContent>
								{guestContactLeadType === ContactLeadType.HOT ? 'Hot' : 'Cold'}{' '}
								Lead
							</TooltipContent>
						</Tooltip>
					) : null}
				</div>
			</Link>
			{waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? (
				<fetcher.Form
					{...getFormProps(form)}
					method="post"
					action={`/api/guests/${guest.id}/review`}
					className="flex items-center gap-x-3 absolute right-3 bottom-3 z-10"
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
						Reject <Spinner className="size-4" active={isLoading} />
					</Button>
					<Button
						type="submit"
						variant="success"
						size="xs"
						name={fields.reviewStatus.name}
						value="approved"
						disabled={isPending}
					>
						Approve <Spinner className="size-4" active={isLoading} />
					</Button>
				</fetcher.Form>
			) : null}
		</Card>
	)
}
