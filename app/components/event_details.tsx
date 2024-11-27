import {Cancel01Icon} from '@hugeicons/react'
import {
	type Address,
	type Event,
	type EventImage,
	type EventImageVariant,
	type User,
} from '@prisma/client'
import {Link} from '@remix-run/react'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {cn} from '~/utils/misc'
import {CalendarDropdown} from './calendar_dropdown'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {EventAddress} from './event_address'
import {EventCountdown} from './event_countdown'
import {H1} from './h1'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from './ui/tooltip'

type EventProps = Pick<
	Event,
	| 'id'
	| 'title'
	| 'startDate'
	| 'endDate'
	| 'timezone'
	| 'cancelledAt'
	| 'draft'
	| 'description'
> & {
	address: Pick<
		Address,
		| 'street'
		| 'street2'
		| 'city'
		| 'state'
		| 'postalCode'
		| 'country'
		| 'latitude'
		| 'longitude'
	> | null
	user: Pick<User, 'firstName' | 'lastName'>
	image:
		| (Pick<EventImage, 'id'> & {
				variants: Pick<EventImageVariant, 'url'>[]
		  })
		| null
}

export interface EventDetailsProps {
	event: EventProps
}

export function EventDetails({event}: EventDetailsProps) {
	const [open, setOpen] = useState(false)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const [imageLoaded, setImageLoaded] = useState(false)

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<div className="flex items-start justify-between max-w-full overflow-hidden text-ellipsis gap-3">
					<div className="flex flex-col">
						<H1 className="mb-0 font-unbounded text-3xl sm:text-4xl md:text-5xl text-ellipsis overflow-hidden text-wrap">
							{event.title}
						</H1>
						<span className="capitalize font-semibold font-heading text-muted-foreground">
							By {event.user.firstName} {event.user.lastName}
						</span>
					</div>
					<div className="flex items-center gap-3 justify-end">
						<Badge
							className="w-fit"
							variant={
								event.cancelledAt
									? 'destructive'
									: event.draft
										? 'secondary'
										: 'success'
							}
						>
							{event.cancelledAt ? 'cancelled' : event.draft ? 'draft' : 'live'}
						</Badge>
						{event.cancelledAt ? null : (
							<>
								<TooltipProvider>
									<Tooltip>
										<TooltipTrigger asChild>
											<Button
												type="button"
												variant="ghost"
												size="icon"
												className="text-destructive hover:text-destructive group focus:outline-none text-xs shrink-0"
												onClick={() => setOpen(true)}
											>
												<span className="sr-only">Cancel event</span>
												<Cancel01Icon className="size-6" />
											</Button>
										</TooltipTrigger>
										<TooltipContent>Cancel event</TooltipContent>
									</Tooltip>
								</TooltipProvider>
								<ConfirmDeleteDialog
									id={event.id}
									open={open}
									setOpen={setOpen}
									resource="event"
									title="Cancel this event?"
									description="Are you sure you want to cancel this event? This action is irreversible and will notify all guests of the cancellation."
									action="Cancel event"
									cancelText="Keep event"
								/>
							</>
						)}
					</div>
				</div>

				<div className="flex flex-col gap-3">
					<EventCountdown
						startDate={startDate}
						endDate={endDate}
						timezone={event.timezone}
					/>
					<CalendarDropdown event={event} />
					<EventAddress address={event.address} />
					<div className="flex items-center justify-between gap-3">
						<Link
							to={`/events/p/${event.id}`}
							prefetch="intent"
							className={cn(
								buttonVariants({variant: 'default'}),
								'flex-1 md:hidden',
							)}
						>
							Preview event
						</Link>
						<Link
							to={`/events/p/${event.id}`}
							prefetch="intent"
							className={cn(
								buttonVariants({variant: 'primary'}),
								'flex-1 hidden md:inline-flex',
							)}
						>
							Preview event
						</Link>
						<Link
							to=".?share=true"
							className={cn(
								buttonVariants({variant: 'primary'}),
								'flex-1 md:hidden',
							)}
						>
							Share event
						</Link>
					</div>
				</div>
			</div>

			{event.image?.variants[0].url ? (
				<img
					src={event.image.variants[0].url}
					alt={event.title}
					onLoad={() => setImageLoaded(true)}
					loading="lazy"
					className={cn('mx-auto border rounded-lg', {
						'animate-bg-pulse': !imageLoaded,
					})}
				/>
			) : null}
			{event.description && convert(event.description) ? (
				<article
					className="prose prose-body lg:prose-xl [&>p]:leading-6 float-left"
					dangerouslySetInnerHTML={{
						__html: event.description,
					}}
				/>
			) : (
				<article className="italic text-secondary-700">
					No description provided
				</article>
			)}
		</div>
	)
}
