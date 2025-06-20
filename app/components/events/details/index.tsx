import {AspectRatio} from '@/components/ui/aspect-ratio'
import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {getEventConfigComponentProps} from '@/utils/events/event-config'
import {getContrastingColor, shiftHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {
	type Address,
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {toZonedTime} from 'date-fns-tz'
import {useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {CalendarDropdown} from '../../calendar-dropdown'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../ui/tooltip'
import EventLogo from '../logo'
import EventDescription from './description'
import {EventAddress} from './event-address'
import {EventCountdown} from './event-countdown'
import EventImageComp from './image'
import {PostRegistrationDialog} from './post-registration-dialog'
import RegisterRsvpLink from './register-rsvp-link'

export type EventProps = Pick<
	Event,
	| 'id'
	| 'title'
	| 'startDate'
	| 'endDate'
	| 'timezone'
	| 'cancelledAt'
	| 'draft'
	| 'description'
	| 'placeholderImageNumber'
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
	guests: {firstName: string; lastName: string; id: string}[]
	eventConfig?: PreviewEventConfig | null
	registered?: boolean
	mode?: 'public' | 'preview'
	isEventAdmin?: boolean
	eventLogoUrl?: string
	eventLogoAdded: boolean
	googleMapsAPIKey?: string
}

export function EventDetails({
	event,
	guests,
	eventConfig,
	registered,
	mode = 'public',
	isEventAdmin,
	eventLogoUrl,
	eventLogoAdded,
	googleMapsAPIKey,
}: EventDetailsProps) {
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const [token] = useQueryState('token')
	let mapLink: string = ''
	const mapZoom = 15

	const addressParts = [
		event.address?.street,
		event.address?.city,
		event.address?.state,
		event.address?.postalCode,
		event.address?.country,
	]
		.filter(Boolean)
		.join(', ')

	const hasCoords = event.address?.latitude && event.address?.longitude

	mapLink = event.address
		? `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${encodeURIComponent(addressParts)}${hasCoords ? `&center=${event.address.latitude},${event.address.longitude}` : ''}&zoom=${mapZoom}`
		: `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&center=48.861885,2.358960&zoom=${mapZoom}`
	const titleEventConfigProps = getEventConfigComponentProps({
		type: 'title',
		eventConfig,
	})

	return (
		<>
			<PostRegistrationDialog
				event={event}
				eventConfig={eventConfig}
				showLocation={eventConfig?.showLocation}
			/>
			<div
				className={cn('grid w-full grid-cols-1 gap-8', {
					'md:grid-cols-2': mode === 'public',
					'lg:grid-cols-2': mode === 'preview',
				})}
			>
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-3">
						<EventLogo
							eventId={event.id}
							eventLogoAdded={eventLogoAdded}
							eventConfig={eventConfig}
							eventLogoUrl={eventLogoUrl}
							isEventAdmin={isEventAdmin}
						/>
						<div className="flex max-w-full items-start justify-between gap-3 overflow-hidden text-ellipsis">
							<div>
								<h1
									className={cn(
										titleEventConfigProps.className,
										'mb-0 overflow-hidden text-ellipsis text-wrap font-unbounded',
										event.title.split(' ').every(word => word.length < 10)
											? '!text-3xl sm:!text-4xl md:!text-5xl'
											: '!text-xl sm:!text-2xl md:!text-4xl',
									)}
									{...titleEventConfigProps.props}
								>
									{event.title}
								</h1>
								<h2
									className={cn(
										'flex sm:hidden',
										titleEventConfigProps.className,
									)}
									{...titleEventConfigProps.props}
								>
									<span>Hosted by {event.client.name}</span>
								</h2>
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
								className="sm:hidden"
							/>

							<CalendarDropdown
								event={event}
								color={eventConfig?.accentColor}
								bgColor={eventConfig?.bgColor}
								showLocation={eventConfig?.showLocation ?? true}
							/>
							{event.address && eventConfig?.showLocation !== false ? (
								<EventAddress
									address={event.address}
									color={eventConfig?.accentColor}
									bgColor={eventConfig?.bgColor}
								/>
							) : null}
							<h2
								className={cn(
									'hidden flex-col sm:flex',
									titleEventConfigProps.className,
								)}
								{...titleEventConfigProps.props}
							>
								<span className="text-base">Hosted by</span>
								<span className="text-2xl">{event.client.name}</span>
							</h2>
							<RegisterRsvpLink
								event={event}
								eventConfig={eventConfig}
								token={token}
								registered={registered}
							/>
						</div>
					</div>
					<div
						className={cn('flex flex-col gap-y-3', {
							'md:hidden': mode === 'public',
							'lg:hidden': mode === 'preview',
						})}
					>
						<EventImageComp event={event} eventConfig={eventConfig} />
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
							className="hidden sm:block"
						/>
					</div>
					<EventDescription event={event} eventConfig={eventConfig} />

					{eventConfig?.showAttendance !== false ? (
						<div className="flex flex-col">
							<p
								className="flex items-center justify-between font-heading text-lg font-semibold normal-case"
								style={{color: eventConfig?.accentColor}}
							>
								{guests.length} {pluralize('guest', guests.length)} attending
							</p>
							<div className="flex items-center gap-x-2">
								{guests.slice(0, 5).map((guest, index) => (
									<Tooltip key={guest.id}>
										<TooltipTrigger asChild>
											<div
												key={guest.id}
												className={cn(
													'flex size-12 items-center justify-center rounded-full border bg-accent',
													{'-ml-[20px]': index > 0},
												)}
												style={{
													zIndex: guests.length - index,
													backgroundColor: eventConfig?.bgColor
														? shiftHexColor(eventConfig.bgColor)
														: '',
												}}
											>
												<p
													className="font-medium text-muted-foreground"
													style={{
														color: eventConfig?.textColor
															? eventConfig.textColor
															: eventConfig?.bgColor
																? getContrastingColor(eventConfig.bgColor)
																: '',
													}}
												>
													{guest.firstName[0]}
													{guest.lastName[0]}
												</p>
											</div>
										</TooltipTrigger>
										<TooltipContent>
											{guest.firstName} {guest.lastName}
										</TooltipContent>
									</Tooltip>
								))}
								{guests.length > 5 ? (
									<div
										className="z-0 -ml-[20px] flex size-12 items-center justify-center rounded-full border bg-accent pl-2"
										style={{
											backgroundColor: eventConfig?.bgColor
												? shiftHexColor(eventConfig.bgColor)
												: '',
										}}
									>
										<p
											className="!text-xs font-medium text-muted-foreground"
											style={{
												color: eventConfig?.textColor
													? eventConfig.textColor
													: eventConfig?.bgColor
														? getContrastingColor(eventConfig.bgColor)
														: '',
											}}
										>
											+{guests.length - 5}
										</p>
									</div>
								) : null}
							</div>
						</div>
					) : null}

					{event.address &&
					eventConfig?.showLocation !== false &&
					googleMapsAPIKey ? (
						<AspectRatio
							ratio={16 / 9}
							className="relative h-full w-full overflow-hidden rounded-lg border"
						>
							<iframe
								width="100%"
								height="100%"
								style={{border: 0}}
								src={mapLink}
								allowFullScreen
								title={`Map of event address: ${event.address.street}, ${event.address.city}, ${event.address.state}, ${event.address.postalCode}, ${event.address.country}`}
								aria-label={`Map showing address: ${event.address.street}, ${event.address.city}, ${event.address.state}, ${event.address.postalCode}, ${event.address.country}`}
							/>
						</AspectRatio>
					) : null}
				</div>
				<div
					className={cn('hidden flex-col gap-y-3', {
						'md:flex': mode === 'public',
						'lg:flex': mode === 'preview',
					})}
				>
					<EventImageComp
						event={event}
						eventConfig={eventConfig}
						showPlaceholder
					/>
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
				</div>
			</div>
		</>
	)
}
