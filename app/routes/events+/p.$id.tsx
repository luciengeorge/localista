import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import clsx from 'clsx'
import {createMapLink} from 'create-map-link'
import {format, isEqual, startOfDay} from 'date-fns'
import {useState} from 'react'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {PinLocationIcon} from '~/components/icons/pin_location_icon'
import {SquareArrowUpRightIcon} from '~/components/icons/square_arrow_up_right_icon'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {buttonVariants} from '~/components/ui/button'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'
	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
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

	return json({event, locale, apiKey: process.env.GOOGLE_MAPS_API_KEY})
}

export default function PublicEvent() {
	const {event, locale, apiKey} = useLoaderData<typeof loader>()
	const startDate = new Date(event.startDate)
	const endDate = new Date(event.endDate)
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

	return (
		<div className="max-w-5xl mx-auto">
			<div className="grid md:grid-cols-2 place-content-center gap-10">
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
				<div>
					<h1 className="mb-3">{event.title}</h1>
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
									{formatTime(event.startDate, locale)} -{' '}
									{formatTime(event.endDate, locale)}{' '}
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
					<div className="bg-background p-4 rounded-3xl">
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
		</div>
	)
}
