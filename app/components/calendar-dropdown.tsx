import {formatAddress} from '@/utils/events/events'
import {cn} from '@/utils/misc/misc'
import {type Address, type Event} from '@prisma/client'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {formatISO} from 'date-fns'
import {convert} from 'html-to-text'
import {Link} from 'react-router'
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
				<div className="px-4 py-2 text-left">
					<h3 className="font-body text-base font-medium normal-case">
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
							'group flex w-full items-center justify-start gap-3 text-left text-secondary-950 transition-all hover:bg-secondary-100',
						)}
						download={name === 'Apple'}
					>
						<Icon className="size-4 transition-all group-hover:scale-110 group-hover:fill-primary" />
						<span className="transition-all group-hover:text-primary">
							{name}
						</span>
					</Link>
				))}
			</PopoverContent>
		</Popover>
	)
}
