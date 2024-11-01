import {PinLocation03Icon, SquareArrowUpRightIcon} from '@hugeicons/react'
import {Link, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useState} from 'react'
import {
	type RelativeFontSizeValues,
	RelativeFontSizeValuesByType,
	type loader as eventLoader,
} from '~/routes/events+/p.$id'
import {formatAddress} from '~/utils/event_address'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'
import {Calendar} from './calendar'
import {CalendarDropdown} from './calendar_dropdown'
import {AppleIcon} from './icons/apple_icon'
import {GoogleCalendarIcon} from './icons/google_calendar_icon'
import {MicrosoftIcon} from './icons/microsoft_icon'
import {OutlookIcon} from './icons/outlook_icon'
import {YahooIcon} from './icons/yahoo_icon'
import {AspectRatio} from './ui/aspect-ratio'

export function EventTimeAndLocation({className}: {className?: string}) {
	const {event, locale, apiKey} = useLoaderData<typeof eventLoader>()
	const eventConfig = event.eventConfig
	const [mapLoaded, setMapLoaded] = useState(false)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const formatString = 'iiii, MMM do'
	const formattedStartDate = format(startDate, formatString)
	const formattedEndDate = format(endDate, formatString)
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
		<div className={className}>
			<div className="flex items-center gap-3">
				<Calendar
					date={event.startDate}
					tz={event.timezone}
					color={eventConfig?.accentColor ?? undefined}
				/>
				<div
					className="flex flex-col justify-center"
					style={
						eventConfig
							? {
									color: eventConfig.textColor,
									fontFamily:
										eventConfig.textFont !== 'default'
											? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
											: '',
								}
							: {}
					}
				>
					<p
						className={cn(
							'text-base font-semibold',
							RelativeFontSizeValuesByType.text[
								(eventConfig?.textFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toTailwindCn,
						)}
					>
						{sameDay
							? formattedStartDate
							: `${formattedStartDate} - ${formattedEndDate}`}
					</p>
					<p
						className={cn(
							'text-base font-semibold',
							RelativeFontSizeValuesByType.text[
								(eventConfig?.textFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toTailwindCn,
						)}
					>
						{formatTime(startDate, locale)} - {formatTime(endDate, locale)}{' '}
						{getAbbreviation(event.timezone)}
					</p>
				</div>
			</div>
			<div className="group flex flex-col gap-6">
				{address ? (
					<Link
						target="_blank"
						className={cn('flex items-center gap-3', {
							'group-hover:opacity-75 transition-opacity':
								eventConfig?.textColor,
							'group-hover:text-primary transition-colors':
								!eventConfig?.textColor,
						})}
						to={mapLink}
					>
						<div
							className="flex items-center justify-center size-11 bg-white/50 border border-primary rounded-lg"
							style={{
								borderColor: eventConfig?.accentColor ?? '',
							}}
						>
							<PinLocation03Icon
								className="size-5 text-primary"
								variant="solid"
								style={{color: eventConfig?.accentColor ?? ''}}
							/>
						</div>
						<div
							className="flex flex-col"
							style={
								eventConfig
									? {
											color: `${eventConfig.textColor} !important`,
											fontFamily:
												eventConfig.textFont !== 'default'
													? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
													: '',
										}
									: {}
							}
						>
							<div className="flex items-center gap-3  ">
								<span
									className={cn(
										'font-semibold text-base',
										RelativeFontSizeValuesByType.text[
											(eventConfig?.textFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
								>
									{address}
								</span>
								<SquareArrowUpRightIcon className="size-5" />
							</div>
							<span
								className={cn(
									'font-semibold text-base',
									RelativeFontSizeValuesByType.text[
										(eventConfig?.textFontSize ??
											'normal') as keyof RelativeFontSizeValues
									].toTailwindCn,
								)}
							>
								{city}
							</span>
						</div>
					</Link>
				) : (
					<p className="italic">No address provided</p>
				)}
				<CalendarDropdown calendarLinks={calendarLinks} />
			</div>
			{address ? (
				<div className="flex flex-col gap-3">
					<h2
						className={cn(
							'text-base font-semibold leading-7 text-primary border-b border-secondary-200 pb-2 mb-3',
							RelativeFontSizeValuesByType.accent[
								(eventConfig?.accentFontSize ??
									'normal') as keyof RelativeFontSizeValues
							].toTailwindCn,
						)}
						style={
							eventConfig
								? {
										color: eventConfig.accentColor,
										fontFamily:
											eventConfig.accentFont !== 'default'
												? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
												: '',
									}
								: {}
						}
					>
						Location
					</h2>
					<div
						className="flex flex-col"
						style={
							eventConfig
								? {
										color: eventConfig.textColor,
										fontFamily:
											eventConfig.textFont !== 'default'
												? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
												: '',
									}
								: {}
						}
					>
						<p
							className={cn(
								'text-base font-semibold',
								RelativeFontSizeValuesByType.text[
									(eventConfig?.textFontSize ??
										'normal') as keyof RelativeFontSizeValues
								].toTailwindCn,
							)}
						>
							{address}
						</p>
						<p
							className={cn(
								RelativeFontSizeValuesByType.text[
									(eventConfig?.textFontSize ??
										'normal') as keyof RelativeFontSizeValues
								].toTailwindCn,
							)}
						>
							{addressDetails}
						</p>
					</div>
					<div className="flex flex-col gap-3">
						<AspectRatio ratio={2 / 1}>
							<iframe
								name="google-map"
								title="google-map"
								className={cn('w-full h-full rounded-md', {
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
	)
}
