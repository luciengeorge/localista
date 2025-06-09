import {ConfirmDeleteDialog} from '@/components/confirm_delete_dialog'
import {ContactAvatar} from '@/components/contacts/contact-avatar'
import {CloudIcon} from '@/components/icons/cloud-icon'
import {FlameIcon} from '@/components/icons/flame-icon'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from '@/components/ui/hybrid-tooltip'
import {useIsMobile} from '@/hooks/use-mobile'
import {type action as reviewGuestAction} from '@/routes/api+/guests+/$id+/review'
import {type LoaderReturnType} from '@/routes/events+/$id+/guests'
import {formatTimeDuration} from '@/utils/date-time/date-time'
import {ReviewGuestSchema} from '@/utils/guests/schemas'
import {cn} from '@/utils/misc/misc'
import {mergeSearchParams} from '@/utils/web-http/web'
import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	CorporateIcon,
	MoreVerticalCircle01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {ContactLeadType, EventType, ReviewStatus, Rsvp} from '@prisma/client'
import pluralize from 'pluralize'
import {useState} from 'react'
import {Link, useFetcher, useSearchParams} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'

export function GuestCard({
	guest,
	waitlistEnabled,
	eventType,
	isPaidEvent,
}: {
	guest: Awaited<LoaderReturnType['guests']>[number]
	waitlistEnabled: boolean
	eventType: EventType
	isPaidEvent: boolean
}) {
	const isMobile = useIsMobile()
	const [searchParams] = useSearchParams()
	const [open, setOpen] = useState(false)

	const checkedIn = Boolean(
		guest.eventCheckIns.find(
			checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
		),
	)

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
	const lastScan = guest.scans[0]

	return (
		<Card
			key={`guest-${guest.id}`}
			className={cn(
				'relative isolate cursor-pointer transition-all hover:border-border hover:ring-1 hover:ring-border',
				{'bg-white': isMobile},
			)}
		>
			<DropdownMenu>
				<DropdownMenuTrigger className="absolute right-3 top-3 z-10">
					<MoreVerticalCircle01Icon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem asChild>
						<Button
							type="button"
							variant="link-destructive"
							onClick={() => setOpen(true)}
							className="group flex h-auto w-full items-center justify-start px-2 py-1.5 text-xs text-destructive hover:bg-secondary-100 focus:outline-none"
						>
							<UserMinus01Icon className="size-4" />
							<span>Remove Guest</span>
						</Button>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<ConfirmDeleteDialog
				id={guest.id}
				open={open}
				setOpen={setOpen}
				title="Remove this guest?"
				description="Are you sure you want to remove this guest from the event? This action is permanent and cannot be undone."
				resource="guest"
				path={`/api/guests/${guest.id}`}
			/>
			<div className="flex h-full flex-col justify-between gap-y-2 p-3">
				<div className="flex items-center gap-x-2">
					<ContactAvatar
						contact={guest.contact}
						className="border text-foreground"
						fallbackClassName="bg-secondary-100"
					/>
					<div>
						<p>
							<Link
								to={`/events/${guest.eventId}/guests/${guest.id}?${mergeSearchParams(searchParams, {detailsTab: waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? 'registration-review' : null}).toString()}`}
								prefetch="intent"
								preventScrollReset
								className="text-lg !text-foreground"
							>
								<span className="absolute inset-0" />
								{`${guest.contact.firstName} ${guest.contact.lastName}`}
							</Link>
						</p>
						{guest.contact.company?.name ? (
							<p className="flex items-center gap-x-2 font-heading text-sm font-medium uppercase text-foreground/90">
								<CorporateIcon className="size-4" strokeWidth={2} />
								<span className="c-text-inherit font-heading">
									{guest.contact.company?.name}
								</span>
							</p>
						) : null}
						<p className="font-heading text-xs uppercase text-muted-foreground">
							{guest.contact.companyPosition}
						</p>
					</div>
				</div>

				<div className="flex items-end justify-between">
					<div className="scrollbar-none flex items-center gap-x-2 overflow-x-scroll">
						{guestContactLeadType ? (
							<HybridTooltip>
								<HybridTooltipTrigger asChild>
									<div className="relative flex size-5 flex-col justify-end rounded-md border bg-gray-200">
										{guestContactLeadType === ContactLeadType.HOT ? (
											<FlameIcon className="absolute-center h-full shrink-0" />
										) : (
											<CloudIcon className="absolute-center h-full shrink-0" />
										)}
									</div>
								</HybridTooltipTrigger>
								<HybridTooltipContent>
									{guestContactLeadType === ContactLeadType.HOT
										? 'Hot'
										: 'Cold'}{' '}
									Lead
								</HybridTooltipContent>
							</HybridTooltip>
						) : null}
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
						{eventType === EventType.THIRD_PARTY ? (
							<Badge variant="default">
								{guest.scans.length === 0
									? 'Added manually'
									: `Scanned ${pluralize('time', guest.scans.length, true)}`}
							</Badge>
						) : null}
						{isPaidEvent ? (
							<Badge
								variant={guest.payments.length > 0 ? 'success' : 'warning'}
							>
								{guest.payments.length === 0 ? 'Unpaid' : 'Paid'}
							</Badge>
						) : null}
					</div>

					<p className="font-heading text-xs uppercase text-muted-foreground">
						{formatTimeDuration(
							new Date().getTime() -
								(lastScan?.scannedAt ?? guest.createdAt).getTime(),
						)}{' '}
						ago
					</p>
				</div>
			</div>
			{waitlistEnabled && guest.reviewStatus === ReviewStatus.PENDING ? (
				<fetcher.Form
					{...getFormProps(form)}
					method="post"
					action={`/api/guests/${guest.id}/review`}
					className="absolute bottom-3 right-3 z-10 flex items-center gap-x-3"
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
						loading={isLoading}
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
						loading={isLoading}
					>
						Approve
					</Button>
				</fetcher.Form>
			) : null}
		</Card>
	)
}
