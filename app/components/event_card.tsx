import {useSearchParams} from '@remix-run/react'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {type loader as eventsLoader} from '~/routes/events+/index.tsx'
import {formatAddress} from '~/utils/event_address.ts'
import {cn, formatTime, getAbbreviation} from '~/utils/misc.tsx'
import {Calendar} from './calendar.tsx'
import {LocalistaEnvelope} from './icons/localista_envelope.tsx'
import {PinLocationIcon} from './icons/pin_location_icon.tsx'
import {AspectRatio} from './ui/aspect-ratio.tsx'
import {Card, CardContent, CardHeader, CardTitle} from './ui/card.tsx'

type LoaderReturnType = Awaited<ReturnType<typeof eventsLoader>>

export function EventCard({
	event,
	locale,
}: {
	event: LoaderReturnType['data']['events'][0]

	locale: string
}) {
	const [imageLoaded, setImageLoaded] = useState(false)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const address = event.address
		? formatAddress(event.address, {
				street: true,
				street2: true,
				country: true,
				state: true,
				postalCode: true,
			})
		: null
	const [, setSearchParams] = useSearchParams()

	return (
		<button
			type="button"
			className="text-left hover:shadow rounded-xl transition-shadow"
			onClick={() => setSearchParams({eventId: event.id})}
		>
			<Card>
				<AspectRatio ratio={1 / 1}>
					{event.image?.variants[0]?.url ? (
						<img
							src={event.image.variants[0].url}
							alt={event.title}
							onLoad={() => setImageLoaded(true)}
							loading="lazy"
							className={cn(
								'w-full h-full object-cover object-center rounded-t-xl',
								{
									'animate-bg-pulse': !imageLoaded,
								},
							)}
						/>
					) : (
						<div className="w-full h-full bg-secondary-100 rounded-t-xl flex items-center justify-center">
							<LocalistaEnvelope className="size-1/4" />
						</div>
					)}
				</AspectRatio>
				<CardHeader>
					<div className="flex justify-between items-center gap-2">
						<div className="flex flex-col grow-0 text-ellipsis overflow-hidden text-nowrap">
							<CardTitle className="text-ellipsis overflow-hidden text-nowrap">
								{event.title}
							</CardTitle>
							<p className="text-base">
								{formatTime(startDate, locale)} - {formatTime(endDate, locale)}{' '}
								{getAbbreviation(event.timezone)}
							</p>
						</div>
						<Calendar
							date={event.startDate}
							tz={event.timezone}
							className="!mt-0 shrink-0"
							size="sm"
						/>
					</div>
				</CardHeader>
				<CardContent>
					{address ? (
						<div className="flex items-center gap-2 text-ellipsis overflow-hidden text-nowrap">
							<PinLocationIcon className="size-5 text-primary shrink-0" />
							<span className="text-base text-ellipsis overflow-hidden text-nowrap">
								{address}
							</span>
						</div>
					) : (
						<p className="italic">No address provided</p>
					)}
				</CardContent>
			</Card>
		</button>
	)
}
