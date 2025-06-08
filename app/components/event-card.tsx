import {type LoaderReturnType} from '@/routes/events+/index.tsx'
import {formatTime, getAbbreviation} from '@/utils/date-time/date-time.ts'
import {formatAddress} from '@/utils/events/events.ts'
import {cn} from '@/utils/misc/misc.ts'
import {formatDistance, isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useState} from 'react'
import {Link} from 'react-router'
import {getEventPlaceholderImageUrl} from '../utils/events/events.client.ts'
import {Calendar} from './calendar.tsx'
import {LocalistaEnvelope} from './icons/localista-envelope.tsx'
import LocationPinIcon from './icons/location-pin-icon.tsx'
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
			className="transform-gpu rounded-xl text-left transition-transform hover:shadow"
			to={`/events/${event.id}`}
		>
			<Card>
				<AspectRatio ratio={1 / 1} className="relative">
					<div className="absolute inset-0 rounded-t-xl bg-black/10 sm:hidden" />
					<Badge
						className="absolute right-2 top-2 gap-2"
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
									<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
									<span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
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
								'h-full w-full rounded-t-xl object-cover object-center',
								{
									'animate-bg-pulse': !imageLoaded,
								},
							)}
						/>
					) : (
						<div className="flex h-full w-full items-center justify-center rounded-t-xl bg-secondary-100">
							<LocalistaEnvelope className="size-1/4" />
						</div>
					)}
					<Calendar
						date={event.startDate}
						tz={event.timezone}
						className="absolute left-2 top-2 !mt-0 shrink-0 sm:hidden"
						size="sm"
					/>
				</AspectRatio>
				<CardHeader>
					<div className="flex items-center justify-between gap-2">
						<div className="flex grow-0 flex-col overflow-hidden text-ellipsis text-nowrap">
							<CardTitle className="overflow-hidden text-ellipsis text-nowrap text-sm font-bold sm:text-lg">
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
							className="!mt-0 hidden shrink-0 sm:block"
							size="sm"
						/>
					</div>
				</CardHeader>
				<CardContent>
					{address ? (
						<div className="flex items-center gap-2 overflow-hidden text-ellipsis text-nowrap">
							<LocationPinIcon className="size-5 shrink-0 text-primary" />
							<span className="overflow-hidden text-ellipsis text-nowrap text-xs sm:text-base">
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
