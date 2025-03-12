import {
	BrushIcon,
	Cancel01Icon,
	File01Icon,
	Settings02Icon,
	Tick02Icon,
} from '@hugeicons/react'
import {
	EventType,
	type Address,
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {Link} from '@remix-run/react'
import {isAfter} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useState} from 'react'
import {
	type PreviewEventConfig,
	type RelativeFontSizeValues,
} from '~/routes/events+/p.$id+'
import {RelativeFontSizeValuesByType} from '~/routes/events+/p.$id+/register'
import {getContrastingColor, shiftHexColor} from '~/utils/colors'
import {getEventConfigComponentProps} from '~/utils/event/event_config'
import {cn} from '~/utils/misc'
import {CalendarDropdown} from './calendar-dropdown'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {EventAddress} from './event-address'
import {EventCountdown} from './event-countdown'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {H1} from './ui/heading'
import {Tooltip, TooltipContent, TooltipTrigger} from './ui/tooltip'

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
	| 'type'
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
	client: Pick<Client, 'name' | 'id'>
	image:
		| (Pick<EventImage, 'id'> & {
				variants: Pick<EventImageVariant, 'url'>[]
		  })
		| null
	form: any
} & {
	client: Pick<Client, 'slug'>
}

export interface EventDetailsProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
	registered?: boolean
	setConfigFormOpen?: (open: boolean) => void
	mode?: 'public' | 'preview'
	userInOrg?: boolean
	showCancel?: boolean
}

export function EventDetails({
	event,
	eventConfig,
	registered,
	setConfigFormOpen,
	mode = 'public',
	showCancel,
	userInOrg = false,
}: EventDetailsProps) {
	const [open, setOpen] = useState(false)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const [imageLoaded, setImageLoaded] = useState(false)
	const eventEnded = isAfter(new Date(), event.endDate)

	const titleEventConfigProps = getEventConfigComponentProps({
		type: 'title',
		eventConfig,
	})

	const textEventConfigProps = getEventConfigComponentProps({
		type: 'text',
		eventConfig,
	})

	const buttonEventConfigProps = getEventConfigComponentProps({
		type: 'button',
		eventConfig,
	})

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<div className="flex items-start justify-between max-w-full overflow-hidden text-ellipsis gap-3">
					<div className="flex flex-col">
						<H1
							className={cn(
								titleEventConfigProps.className,
								'mb-0 font-unbounded text-3xl sm:text-4xl md:text-5xl text-ellipsis overflow-hidden text-wrap',
							)}
							{...titleEventConfigProps.props}
						>
							{event.title}
						</H1>
						<span
							className="capitalize font-semibold font-heading text-muted-foreground"
							style={{
								color: eventConfig?.bgColor
									? getContrastingColor(eventConfig.bgColor)
									: '',
							}}
						>
							By {event.client.name}
						</span>
					</div>
					<div className="flex items-center gap-2 justify-end">
						{mode === 'preview' ? (
							<>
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
									{event.cancelledAt
										? 'cancelled'
										: event.draft
											? 'draft'
											: 'live'}
								</Badge>
								{showCancel && !event.cancelledAt ? (
									<>
										<Button
											type="button"
											variant="ghost"
											className="text-destructive hover:text-destructive group focus:outline-none text-xs shrink-0"
											onClick={() => setOpen(true)}
										>
											<span className="sr-only">Cancel event</span>
											<Cancel01Icon className="size-6" />
										</Button>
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
								) : null}
							</>
						) : mode === 'public' && userInOrg ? (
							<>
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
									{event.cancelledAt
										? 'cancelled'
										: event.draft
											? 'draft'
											: 'live'}
								</Badge>
								<DropdownMenu>
									<DropdownMenuTrigger
										className={cn(
											buttonVariants({
												variant: 'ghost',
												size: 'icon',
											}),
											'!ring-0',
										)}
										asChild
									>
										<Tooltip>
											<TooltipTrigger asChild>
												<Button
													type="button"
													variant="unset"
													size="unset"
													className="size-5"
													style={{
														color: eventConfig?.bgColor
															? getContrastingColor(eventConfig.bgColor)
															: '',
													}}
												>
													{' '}
													<Settings02Icon
														className="size-5"
														style={{
															color: eventConfig?.bgColor
																? getContrastingColor(eventConfig.bgColor)
																: '',
														}}
													/>
												</Button>
											</TooltipTrigger>
											<TooltipContent>Options</TooltipContent>
										</Tooltip>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<DropdownMenuItem
											onClick={() => setConfigFormOpen?.(true)}
											className="gap-2"
										>
											<BrushIcon className="size-4 group-hover:!text-[#44BCFF]" />
											<span className="group-hover:bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] bg-clip-text group-hover:text-transparent">
												Customise theme
											</span>
										</DropdownMenuItem>
										<DropdownMenuItem asChild>
											<Link
												to={`/events/${event.id}/pages`}
												className="w-full flex items-center gap-2"
											>
												<File01Icon className="size-4" />
												<span>Manage pages</span>
											</Link>
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</>
						) : null}
					</div>
				</div>

				<div className="flex flex-col gap-3">
					<EventCountdown
						startDate={startDate}
						endDate={endDate}
						timezone={event.timezone}
						bgColor={eventConfig?.bgColor}
						textColor={
							event.client.id === 'cm6z480us002mn2isvs7k81yx'
								? eventConfig?.textColor
								: undefined
						}
					/>
					<CalendarDropdown
						event={event}
						color={eventConfig?.accentColor}
						bgColor={eventConfig?.bgColor}
						showLocation={eventConfig?.showLocation ?? true}
					/>
					{(eventConfig?.showLocation ?? true) ? (
						<EventAddress
							address={event.address}
							color={eventConfig?.accentColor}
							bgColor={eventConfig?.bgColor}
						/>
					) : null}
					{mode === 'preview' && event.type === EventType.OWNED ? (
						<div className="w-full flex flex-col md:flex-row gap-2">
							<Link
								to={`/events/p/${event.id}`}
								prefetch="intent"
								className={cn('flex-1', buttonVariants({variant: 'default'}))}
							>
								Preview event page
							</Link>
							<Link
								to={`/events/${event.id}?share=true`}
								className={cn(
									buttonVariants(),
									buttonEventConfigProps.className,
									'flex-1',
								)}
								{...buttonEventConfigProps.props}
								{...{
									...buttonEventConfigProps.props,
									style: {
										...buttonEventConfigProps.props.style,
										color: eventConfig?.btnColor
											? getContrastingColor(eventConfig.btnColor, 'very high')
											: '',
									},
								}}
							>
								Share event
							</Link>
						</div>
					) : (
						<Link
							to={
								(registered === true && !userInOrg) || eventEnded || !event.form
									? ''
									: `/events/p/${event.id}/register`
							}
							prefetch="intent"
							className={cn(
								buttonVariants(),
								buttonEventConfigProps.className,
								'flex-1',
							)}
							{...{
								...buttonEventConfigProps.props,
								style: {
									...buttonEventConfigProps.props.style,
									color: eventConfig?.btnColor
										? getContrastingColor(eventConfig.btnColor, 'very high')
										: '',
								},
							}}
						>
							{registered
								? 'Registered'
								: eventEnded || !event.form
									? 'Registration Closed'
									: 'Register'}
							{registered ? <Tick02Icon className="size-4" /> : null}
						</Link>
					)}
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
					style={{
						borderColor: eventConfig?.bgColor
							? shiftHexColor(eventConfig.bgColor, 30)
							: '',
					}}
				/>
			) : null}
			<style>
				{`
          .event-description p, strong {
            color: ${eventConfig?.textColor} !important;
            font-size: ${
							RelativeFontSizeValuesByType.text[
								(eventConfig?.textFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toPX
						}px !important;
          }
        `}
			</style>
			{event.description && convert(event.description) ? (
				<article
					className={cn(
						textEventConfigProps.className,
						'event-description prose prose-body lg:prose-xl [&>p]:leading-6 float-left',
					)}
					dangerouslySetInnerHTML={{
						__html: event.description,
					}}
				/>
			) : (
				<article
					className={cn(
						textEventConfigProps.className,
						'italic text-secondary-700',
					)}
				>
					No description provided
				</article>
			)}
		</div>
	)
}
