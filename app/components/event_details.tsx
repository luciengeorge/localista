import {
	BrushIcon,
	Calendar02Icon,
	Cancel01Icon,
	File01Icon,
	Settings02Icon,
	Tick02Icon,
} from '@hugeicons/react'
import {
	type Address,
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
	type User,
} from '@prisma/client'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useEffect, useRef, useState} from 'react'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getContrastingColor, shiftHexColor} from '~/utils/colors'
import {getEventConfigComponentProps} from '~/utils/event_config'
import {cn} from '~/utils/misc'
import {CalendarDropdown} from './calendar_dropdown'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {EventAddress} from './event_address'
import {EventCountdown} from './event_countdown'
import {H1} from './h1'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {Link} from './ui/link'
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
	| 'externalLandingPageUrl'
	| 'hideInternalLandingPage'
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

	const eventEnded = new Date().getTime() > event.endDate.getTime()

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

	const countRef = useRef(5)
	const externalLandingPageLinkRef = useRef<HTMLAnchorElement>(null)
	const [count, setCount] = useState(5)
	useEffect(() => {
		if (
			event.externalLandingPageUrl &&
			event.hideInternalLandingPage &&
			mode === 'public' &&
			registered
		) {
			const interval = setInterval(() => {
				setCount(prev => prev - 1)
				countRef.current--
				if (countRef.current === 0) {
					externalLandingPageLinkRef?.current?.click()
					clearInterval(interval)
				}
			}, 1000)

			return () => clearInterval(interval)
		}
	}, [])

	return (
		<div
			className="
      flex flex-col gap-6"
		>
			{event.externalLandingPageUrl && event.hideInternalLandingPage ? (
				<div
					className={cn(
						'text-center w-fit mx-auto max-w-[620px] group transition duration-500 hover:duration-200',
						{
							'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ':
								mode === 'public',
						},
					)}
				>
					<div
						className="bg-background size-16 mx-auto grid place-items-center rounded-xl shadow-lg ring-1 ring-border group-hover:-translate-y-0.5 transition duration-500 group-hover:duration-200"
						style={{
							backgroundColor: eventConfig?.bgColor
								? shiftHexColor(eventConfig.bgColor, 50)
								: '',
						}}
					>
						<Calendar02Icon
							className="size-6 text-primary"
							style={{
								color: eventConfig?.titleColor,
							}}
						/>
					</div>
					<H1
						className="text-foreground font-medium mt-6"
						{...titleEventConfigProps.props}
					>
						{event.title}
					</H1>
					<h2
						className="font-medium font-heading text-base"
						style={{color: eventConfig?.accentColor}}
					>
						{registered
							? 'You are registered for this event'
							: 'Register for this event'}
					</h2>
					<p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
						{registered ? (
							<>
								We will redirect you to{' '}
								<Link
									to={event.externalLandingPageUrl}
									target="_blank"
									className="lowercase font-base"
								>
									{event.externalLandingPageUrl}
								</Link>{' '}
								shortly.
							</>
						) : (
							<>
								Or see more details at{' '}
								<Link
									to={event.externalLandingPageUrl}
									target="_blank"
									className="lowercase font-base"
								>
									{event.externalLandingPageUrl}
								</Link>
							</>
						)}
					</p>
					<Link
						ref={externalLandingPageLinkRef}
						to={
							registered
								? event.externalLandingPageUrl
								: `/events/p/${event.id}/register`
						}
						className={cn(
							buttonVariants({variant: 'primary'}),
							'mt-4',
							'shadow-sm active:shadow-none',
							{'hover:opacity-75': eventConfig?.btnColor},
						)}
						style={{
							...buttonEventConfigProps.props.style,
							color: eventConfig?.btnColor
								? getContrastingColor(eventConfig.btnColor, 'very high')
								: '',
						}}
					>
						{registered ? (
							<>{count === 0 ? 'Redirect' : `Redirecting in ${count}`}</>
						) : (
							'Register'
						)}
					</Link>
				</div>
			) : (
				<>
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
									By {event.user.firstName} {event.user.lastName}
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
										<Tooltip>
											<TooltipTrigger asChild>
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<Button
															type="button"
															variant="ghost"
															size="icon"
															className="!ring-0 !outine-none !border-0"
														>
															<Settings02Icon
																className="size-5"
																style={{
																	color: eventConfig?.bgColor
																		? getContrastingColor(eventConfig.bgColor)
																		: '',
																}}
															/>
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem asChild>
															<Button
																variant="link"
																onClick={() => setConfigFormOpen?.(true)}
																className="w-full group"
															>
																<BrushIcon className="size-4 group-hover:!text-[#44BCFF]" />
																<span className="group-hover:bg-gradient-to-r from-[#44BCFF] via-[#FF44EC] to-[#FF675E] bg-clip-text group-hover:text-transparent">
																	Customise theme
																</span>
															</Button>
														</DropdownMenuItem>
														<DropdownMenuItem asChild>
															<Link
																to={`/events/${event.id}/pages`}
																variant="link"
																size="default"
																className="w-full"
															>
																<File01Icon className="size-4" />
																<span>Manage pages</span>
															</Link>
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</TooltipTrigger>
											<TooltipContent>Options</TooltipContent>
										</Tooltip>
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
							<Link
								to={`/events/p/${event.id}/register`}
								disabled={
									(registered === true && !userInOrg) ||
									eventEnded ||
									!event.form ||
									mode === 'preview'
								}
								prefetch="intent"
								variant="primary"
								size="default"
								className={cn(buttonEventConfigProps.className, 'flex-1', {
									'!opacity-100': mode === 'preview',
								})}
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

					{event.description && convert(event.description) ? (
						<article
							className={cn(
								textEventConfigProps.className,
								'prose prose-body lg:prose-xl [&>p]:leading-6 float-left',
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
				</>
			)}
		</div>
	)
}
