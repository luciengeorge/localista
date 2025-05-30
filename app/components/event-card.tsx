import {type LoaderReturnType} from '@/routes/events+/index.tsx'
import {formatTime, getAbbreviation} from '@/utils/date-time/date-time.ts'
import {formatAddress} from '@/utils/events/events.ts'
import {cn} from '@/utils/misc/misc.ts'
import {PinLocation03Icon} from '@hugeicons/react'
import {formatDistance, isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useState} from 'react'
import {Link} from 'react-router'
import {getEventPlaceholderImageUrl} from '../utils/events/events.client.ts'
import {Calendar} from './calendar.tsx'
import {LocalistaEnvelope} from './icons/localista-envelope.tsx'
import {AspectRatio} from './ui/aspect-ratio.tsx'
import {Badge} from './ui/badge.tsx'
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
	const now = toZonedTime(new Date(), event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const isRunning = isAfter(now, startDate) && isBefore(now, endDate)
	const address = event.address
		? formatAddress(event.address, {
				street: true,
				street2: true,
				country: true,
				state: true,
				postalCode: true,
			})
		: null

	const [placeholderImageUrl, setPlaceholderImageUrl] = useState<string | null>(
		null,
	)

	useEffect(() => {
		setPlaceholderImageUrl(
			event.placeholderImageNumber
				? getEventPlaceholderImageUrl(event.placeholderImageNumber)
				: null,
		)
	}, [event.placeholderImageNumber])

	return (
		<Link
			className="text-left hover:shadow rounded-xl transition-transform transform-gpu"
			to={`/events/${event.id}`}
		>
			<Card>
				<AspectRatio ratio={1 / 1} className="relative">
					<div className="absolute inset-0 bg-black/10 rounded-t-xl sm:hidden" />
					<Badge
						className="absolute top-2 right-2 gap-2"
						variant={
							event.cancelledAt
								? 'destructive'
								: isRunning
									? 'success'
									: 'default'
						}
					>
						{event.cancelledAt ? (
							'canceled'
						) : event.draft ? (
							'draft'
						) : isRunning ? (
							<>
								<span className="relative flex size-2">
									<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
									<span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
								</span>
								Running
							</>
						) : (
							formatDistance(startDate, now, {
								addSuffix: true,
								includeSeconds: false,
							})
						)}
					</Badge>
					{event.image?.variants[0]?.url || placeholderImageUrl ? (
						<img
							src={
								(event.image?.variants[0]?.url || placeholderImageUrl) as string
							}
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
						className="!mt-0 shrink-0 sm:hidden absolute top-2 left-2"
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
