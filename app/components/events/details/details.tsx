import {
	EventType,
	type Address,
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {toZonedTime} from 'date-fns-tz'
import {useQueryState} from 'nuqs'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getEventConfigComponentProps} from '~/utils/events/event-config'
import {cn} from '~/utils/misc/misc'
import {CalendarDropdown} from '../../calendar-dropdown'
import {H1, H2} from '../../ui/heading'
import EventLogo from '../logo'
import AdminWidget from './admin-widget'
import EventCancel from './cancel'
import EventDescription from './description'
import {EventAddress} from './event-address'
import {EventCountdown} from './event-countdown'
import EventImageComp from './image'
import PostRegistrationDialog from './post-registration-dialog'
import EventPreviewActions from './preview-actions'
import RegisterRsvpLink from './register-rsvp-link'
import EventStatusBadge from './status-badge'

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
	isEventAdmin?: boolean
	showCancel?: boolean
	eventLogoUrl?: string
	eventLogoAdded: boolean
	googleMapsAPIKey?: string
}

export function EventDetails({
	event,
	eventConfig,
	registered,
	setConfigFormOpen,
	mode = 'public',
	showCancel,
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
	if (event.address && event.address.latitude && event.address.longitude) {
		mapLink = `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${event.address.latitude},${event.address.longitude}&zoom=${mapZoom}`
	} else {
		const addressParts = [
			event.address?.street,
			event.address?.city,
			event.address?.state,
			event.address?.postalCode,
			event.address?.country,
		]
			.filter(Boolean)
			.join(', ')
		mapLink = `https://www.google.com/maps/embed/v1/place?key=${googleMapsAPIKey}&q=${encodeURIComponent(addressParts)}&zoom=${mapZoom}`
	}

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
				className={cn('w-full grid grid-cols-1 gap-8', {
					'md:grid-cols-2': mode === 'public',
				})}
			>
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-3">
						{mode === 'public' ? (
							<EventLogo
								eventId={event.id}
								eventLogoAdded={eventLogoAdded}
								eventConfig={eventConfig}
								eventLogoUrl={eventLogoUrl}
								isEventAdmin={isEventAdmin}
							/>
						) : null}
						<div className="flex items-start justify-between max-w-full overflow-hidden text-ellipsis gap-3">
							<div>
								<H1
									className={cn(
										titleEventConfigProps.className,
										'mb-0 font-unbounded text-3xl sm:text-4xl md:text-5xl text-ellipsis overflow-hidden text-wrap',
									)}
									{...titleEventConfigProps.props}
								>
									{event.title}
								</H1>
								<H2
									className={cn(
										'flex sm:hidden',
										titleEventConfigProps.className,
									)}
									{...titleEventConfigProps.props}
								>
									<span>Hosted by {event.client.name}</span>
								</H2>
							</div>
							<div className="flex items-center gap-2 justify-end">
								{mode === 'preview' ? (
									<>
										<EventStatusBadge event={event} />
										{showCancel && !event.cancelledAt ? (
											<EventCancel event={event} />
										) : null}
									</>
								) : mode === 'public' && isEventAdmin ? (
									<AdminWidget
										event={event}
										eventConfig={eventConfig}
										setConfigFormOpen={setConfigFormOpen}
									/>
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
								className="sm:hidden"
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
							<H2
								className={cn(
									'hidden sm:flex flex-col',
									titleEventConfigProps.className,
								)}
								{...titleEventConfigProps.props}
							>
								<span className="text-base">Hosted by</span>
								<span className="text-2xl">{event.client.name}</span>
							</H2>
							{mode === 'preview' && event.type === EventType.OWNED ? (
								<EventPreviewActions event={event} eventConfig={eventConfig} />
							) : (
								<RegisterRsvpLink
									event={event}
									eventConfig={eventConfig}
									token={token}
									registered={registered}
								/>
							)}
						</div>
					</div>
					<div
						className={cn('flex flex-col gap-y-3', {
							'md:hidden': mode === 'public',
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
					{eventConfig?.showLocation && event.address && googleMapsAPIKey ? (
						<AspectRatio
							ratio={16 / 9}
							className="w-full h-full rounded-lg overflow-hidden border"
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
