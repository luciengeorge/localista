import {formatAddress} from '@/utils/events/events'
import {cn} from '@/utils/misc/misc'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {Link} from 'react-router'
import {type Address, type Event} from '~/prisma/client'
import EventDateWidget from './events/event-date-widget'
import {AppleIcon} from './icons/apple_icon'
import {GoogleCalendarIcon} from './icons/google_calendar_icon'
import {MicrosoftIcon} from './icons/microsoft_icon'
import {OutlookIcon} from './icons/outlook_icon'
import {YahooIcon} from './icons/yahoo_icon'
import {buttonVariants} from './ui/button'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

interface CalendarDropdownProps {
	event: Pick<
		Event,
		'id' | 'title' | 'startDate' | 'endDate' | 'timezone' | 'description'
	> & {
		address: Pick<
			Address,
			'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
		> | null
	}
	color?: string
	bgColor?: string
	showLocation: boolean | undefined
}

export function CalendarDropdown({
	event,
	color,
	bgColor,
	showLocation,
}: CalendarDropdownProps) {
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const formattedStartDate = format(startDate, 'iiii, MMM do')
	const formattedEndDate = format(endDate, 'MMM do')
	const formattedStartTime = format(startDate, 'h:mm a')
	const formattedEndTime = format(endDate, 'h:mm a')
	const description = convert(event.description || '')
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null
	const calendarEvent = {
		title: event.title,
		description: description,
		start: formatISO(event.startDate),
		end: formatISO(event.endDate),
		location: showLocation ? address || '' : '',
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
		<Popover>
			<PopoverTrigger
				id="calendar-dropdown"
				aria-controls="calendar-dropdown-content"
				asChild
			>
				<EventDateWidget
					startDate={event.startDate}
					endDate={event.endDate}
					timezone={event.timezone}
					color={color}
					bgColor={bgColor}
					asDropdown={true}
				/>
			</PopoverTrigger>
			<PopoverContent
				className="min-w-[180px]"
				id="calendar-dropdown-content"
				aria-labelledby="calendar-dropdown"
			>
				<div className="text-left py-2 px-4">
					<h3 className="text-base normal-case font-body font-medium">
						Add to Calendar
					</h3>
					<p className="text-xs text-muted-foreground">Pick yours below.</p>
				</div>
				{calendarLinks.map(({name, to, Icon}) => (
					<Link
						key={to}
						to={to}
						target="_blank"
						rel="noreferrer"
						className={cn(
							buttonVariants({variant: 'link'}),
							'flex items-center gap-3 w-full text-left justify-start text-secondary-950 group hover:bg-secondary-100 transition-all',
						)}
						download={name === 'Apple'}
					>
						<Icon className="size-4 group-hover:fill-primary group-hover:scale-110 transition-all" />
						<span className="group-hover:text-primary transition-all">
							{name}
						</span>
					</Link>
				))}
			</PopoverContent>
		</Popover>
	)
}
