import {Link, json, useLoaderData} from '@remix-run/react'
import clsx from 'clsx'
import {isEqual, startOfDay} from 'date-fns'
import {useState} from 'react'
import {CalendarIcon} from '~/components/icons/calendar_icon'
import {ClockIcon} from '~/components/icons/clock_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {PinIcon} from '~/components/icons/pin_icon'
import {useRouteData} from '~/hooks/use_route_data'
import {type loader as eventLoader} from '~/routes/events+/$id'
import {formatAddress} from '~/utils/event_address'
import {formatDate, formatTime} from '~/utils/misc'

type LoaderReturnType = ReturnType<typeof eventLoader>
type AwaitedLoaderReturnType = Awaited<
	ReturnType<Awaited<LoaderReturnType>['json']>
>

export async function loader() {
	return json({
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
	})
}

export default function EventDetails() {
	const data = useRouteData<AwaitedLoaderReturnType>('routes/events+/$id')
	const {apiKey} = useLoaderData<typeof loader>()
	const event = data?.event
	const locale = data?.locale
	const [imageLoaded, setImageLoaded] = useState(false)

	if (!event) return null

	const startDate = startOfDay(new Date(event.startDate))
	const endDate = startOfDay(new Date(event.endDate))
	const sameDay = isEqual(startDate, endDate)
	const geocoded = event.address?.latitude && event.address?.longitude
	const address = event.address ? formatAddress(event.address) : null

	return (
		<div className="grid md:grid-cols-2 gap-10">
			<div className="flex flex-col gap-4 justify-between order-2 md:order-1">
				<div className="flex flex-col gap-4">
					<div className="flex items-center justify-start gap-3">
						<CalendarIcon className="size-10 text-secondary-900" />
						<h2>
							{sameDay
								? formatDate(event.startDate, locale)
								: `${formatDate(event.startDate, locale)} - ${formatDate(event.endDate, locale)}`}
						</h2>
					</div>
					<div className="flex items-center justify-start gap-3">
						<ClockIcon className="size-10 text-secondary-900" />
						<h4>
							{formatTime(event.startDate, locale)} -{' '}
							{formatTime(event.endDate, locale)}
						</h4>
					</div>
					<div className="flex items-center justify-start gap-3">
						<PinIcon className="size-10 text-secondary-900" />
						{address ? (
							<Link
								target="_blank"
								className="text-xl"
								to={
									geocoded
										? `https://maps.google.com/?ll=${event.address?.latitude},${event.address?.longitude}`
										: `https://maps.google.com/?q${address}`
								}
							>
								{address}
							</Link>
						) : (
							<h4>No address provided</h4>
						)}
					</div>
					{address ? (
						<iframe
							name="google-map"
							title="google-map"
							className="w-full rounded-md"
							height="450"
							style={{border: 0}}
							loading="lazy"
							allowFullScreen
							referrerPolicy="no-referrer-when-downgrade"
							src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}`}
						/>
					) : null}
				</div>
				<div className="border border-secondary-900 rounded-md py-2 px-3 bg-secondary-50">
					<h3>Description</h3>
					{event.description || 'No description provided'}
				</div>
			</div>
			{event.image?.variants[0]?.url ? (
				<div className="w-full h-[500px] rounded-lg order-1 md:order-2">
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
				</div>
			) : (
				<div className="h-[500px] w-full bg-primary-300 rounded-lg  flex items-center justify-center">
					<LocalistaEnvelope className="size-1/4" />
				</div>
			)}
		</div>
	)
}
