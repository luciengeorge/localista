import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import clsx from 'clsx'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {PinLocationIcon} from '~/components/icons/pin_location_icon'
import {SquareArrowUpRightIcon} from '~/components/icons/square_arrow_up_right_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {buttonVariants} from '~/components/ui/button'
import {getUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const user = await getUser(request)
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'
	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			timezone: true,
			description: true,
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			client: {
				select: {
					name: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return json({
		event,
		locale,
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
	})
}

export default function PublicEvent() {
	const {event, locale, apiKey} = useLoaderData<typeof loader>()
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const [imageLoaded, setImageLoaded] = useState(false)
	const formatString = 'iiii, MMM do'
	const formattedStartDate = format(startDate, formatString)
	const formattedEndDate = format(endDate, formatString)
	const address = event.address
		? formatAddress(event.address, {
				street: true,
				street2: true,
				country: false,
				state: false,
				postalCode: false,
			})
		: null
	const city = event.address?.city
	const addressDetails = event.address
		? formatAddress(event.address, {
				street: false,
				street2: false,
				city: true,
				state: true,
				postalCode: true,
				country: true,
			})
		: null
	const [mapLoaded, setMapLoaded] = useState(false)
	const mapLink = createMapLink('search', {
		provider: 'google',
		query:
			event.address?.latitude && event.address?.longitude
				? {
						latitude: event.address.latitude,
						longitude: event.address.longitude,
					}
				: address,
	})

	const calendarAddress = event.address ? formatAddress(event.address) : null
	const calendarEvent = {
		title: event.title,
		description: event.description || '',
		start: formatISO(event.startDate),
		end: formatISO(event.endDate),
		location: calendarAddress || '',
	}
	const googleCalendarLink = google(calendarEvent)
	const appleCalendarLink = ics(calendarEvent)
	const outlookCalendarLink = outlook(calendarEvent)
	const office365CalendarLink = office365(calendarEvent)
	const yahooCalendarLink = yahoo(calendarEvent)
	const calendarLinks = [
		{
			name: 'Google',
			to: googleCalendarLink,
			Icon: GoogleCalendarIcon,
		},
		{
			name: 'Apple',
			to: appleCalendarLink,
			Icon: AppleIcon,
		},
		{
			name: 'Outlook',
			to: outlookCalendarLink,
			Icon: OutlookIcon,
		},
		{
			name: 'Microsoft',
			to: office365CalendarLink,
			Icon: MicrosoftIcon,
		},
		{
			name: 'Yahoo',
			to: yahooCalendarLink,
			Icon: YahooIcon,
		},
	]

	return (
		<div className="max-w-5xl mx-auto">
			<div className="grid grid-cols-1 md:grid-cols-2 place-content-center gap-10">
				<div className="flex flex-col gap-6">
					<div
						className={cn('w-full rounded-lg', {
							'bg-primary-300': !event.image?.variants[0]?.url,
						})}
					>
						<AspectRatio
							ratio={16 / 9}
							className="flex items-center justify-center"
						>
							{event.image?.variants?.[0]?.url ? (
								<img
									src={event.image.variants[0].url}
									alt={event.title}
									onLoad={() => setImageLoaded(true)}
									loading="lazy"
									className={clsx(
										'w-full h-full object-cover object-center rounded-lg',
										{
											'animate-bg-pulse': !imageLoaded,
										},
									)}
								/>
							) : (
								<LocalistaEnvelope className="size-1/6" />
							)}
						</AspectRatio>
					</div>
					<div>
						<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
							Hosted by
						</h2>
						<p className="font-semibold">{event.client.name}</p>
					</div>
					<div>
						<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
							XX Going
						</h2>
					</div>
				</div>
				<div className="flex flex-col gap-6">
					<h1>{event.title}</h1>
					<div className="flex flex-col gap-6">
						<div className="flex items-center gap-3">
							<div className="size-11 rounded-lg border border-primary flex flex-col">
								<div className="w-full bg-primary rounded-t-md flex items-center justify-center">
									<span className="font-semibold text-white !text-xs">
										{format(event.startDate, 'MMM').toUpperCase()}
									</span>
								</div>
								<div className="flex items-center justify-center grow bg-white/50 rounded-b-lg">
									<span className="text-base text-primary font-semibold">
										{startDate.getDate()}
									</span>
								</div>
							</div>
							<div className="flex flex-col justify-center">
								<p className="text-base font-semibold">
									{sameDay
										? formattedStartDate
										: `From ${formattedStartDate} to ${formattedEndDate}`}
								</p>
								<p className="text-base font-semibold">
									{formatTime(startDate, locale)} -{' '}
									{formatTime(endDate, locale)}{' '}
									{getAbbreviation(event.timezone)}
								</p>
							</div>
						</div>
						<div className="group">
							{address ? (
								<Link
									target="_blank"
									className="group-hover:text-primary flex items-center gap-3"
									to={mapLink}
								>
									<div className="flex items-center justify-center size-11 bg-white/50 border border-primary rounded-lg">
										<PinLocationIcon className="size-5 text-primary" />
									</div>
									<div className="flex flex-col">
										<div className="flex items-center gap-3">
											<span className="font-semibold text-base">{address}</span>
											<SquareArrowUpRightIcon className="size-5" />
										</div>
										<span className="font-semibold text-base">{city}</span>
									</div>
								</Link>
							) : (
								<p className="italic">No address provided</p>
							)}
						</div>
						<div>
							<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
								Description
							</h2>
							<p className="text-base leading-7">{event.description}</p>
						</div>
						{address ? (
							<div className="flex flex-col gap-3">
								<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
									Location
								</h2>
								<div className="flex flex-col">
									<p className="text-base font-semibold">{address}</p>
									<p>{addressDetails}</p>
								</div>
								<div className="flex flex-col gap-3">
									<AspectRatio ratio={2 / 1}>
										<iframe
											name="google-map"
											title="google-map"
											className={clsx('w-full h-full rounded-md', {
												'animate-bg-pulse': !mapLoaded,
											})}
											style={{border: 0}}
											loading="lazy"
											onLoad={() => setMapLoaded(true)}
											allowFullScreen
											referrerPolicy="no-referrer-when-downgrade"
											src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`}
										/>
									</AspectRatio>
								</div>
							</div>
						) : null}
					</div>
					<div>
						<h2 className="text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3">
							Add to calendar
						</h2>
						<ul className="flex gap-3">
							{calendarLinks.map(calendarLink => (
								<li key={calendarLink.name}>
									<Link
										to={calendarLink.to}
										className={cn(
											buttonVariants({variant: 'link'}),
											'size-6 p-0 m-0 group',
										)}
										target="_blank"
										download={calendarLink.name === 'Apple'}
									>
										<calendarLink.Icon className="w-full h-full fill-secondary-700 group-hover:fill-primary" />
									</Link>
								</li>
							))}
						</ul>
					</div>
					<Link
						to="#"
						className={buttonVariants({
							variant: 'primary',
							size: 'lg',
							shape: 'pill',
						})}
					>
						RSVP
					</Link>
				</div>
			</div>
		</div>
	)
}
