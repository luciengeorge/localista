import {PinLocation03Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {type LoaderReturnType} from '~/routes/events+/index.tsx'
import {formatAddress} from '~/utils/event_address.ts'
import {cn, formatTime, getAbbreviation} from '~/utils/misc.tsx'
import {Calendar} from './calendar.tsx'
import {LocalistaEnvelope} from './icons/localista_envelope.tsx'
import {AspectRatio} from './ui/aspect-ratio.tsx'
import {Card, CardContent, CardHeader, CardTitle} from './ui/card.tsx'

export function EventCard({
	event,
	locale,
}: {
	event: LoaderReturnType['events'][number]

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

	return (
		<Link
			className="text-left hover:scale-105 hover:shadow-xl rounded-xl transition-transform transform-gpu"
			to={`/events/${event.id}`}
		>
			<Card>
				<AspectRatio ratio={1 / 1} className="relative">
					<div className="absolute inset-0 bg-black/10 rounded-t-xl sm:hidden" />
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
					<Calendar
						date={event.startDate}
						tz={event.timezone}
						className="!mt-0 shrink-0 sm:hidden absolute top-2 right-2"
						size="sm"
					/>
				</AspectRatio>
				<CardHeader>
					<div className="flex justify-between items-center gap-2">
						<div className="flex flex-col grow-0 text-ellipsis overflow-hidden text-nowrap">
							<CardTitle className="text-ellipsis overflow-hidden text-nowrap text-sm font-bold sm:text-lg">
								{event.title}
							</CardTitle>
							<p className="text-xs sm:text-base">
								{formatTime(startDate, locale)} - {formatTime(endDate, locale)}{' '}
								{getAbbreviation(event.timezone)}
							</p>
						</div>
						<Calendar
							date={event.startDate}
							tz={event.timezone}
							className="!mt-0 shrink-0 hidden sm:block"
							size="sm"
						/>
					</div>
				</CardHeader>
				<CardContent>
					{address ? (
						<div className="flex items-center gap-2 text-ellipsis overflow-hidden text-nowrap">
							<PinLocation03Icon
								className="size-5 text-primary shrink-0"
								variant="solid"
							/>
							<span className="text-xs sm:text-base text-ellipsis overflow-hidden text-nowrap">
								{address}
							</span>
						</div>
					) : (
						<p className="italic">No address provided</p>
					)}
				</CardContent>
			</Card>
		</Link>
	)
}
