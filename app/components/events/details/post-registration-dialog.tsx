import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import confetti from 'canvas-confetti'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {useEffect} from 'react'
import {Link} from 'react-router'
import {Calendar} from '~/components/calendar'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {buttonVariants} from '~/components/ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogTitle,
} from '~/components/ui/responsive-dialog'
import {type PreviewEventConfig} from '~/routes/events+/p.$id+'
import {getAbbreviation} from '~/utils/date-time/date-time'
import {formatAddress} from '~/utils/events/events'
import {lightenHexColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {type EventProps} from './details'

interface PostRegistrationDialogProps {
	event: EventProps
	eventConfig?: PreviewEventConfig | null
	showLocation?: boolean
}

export function PostRegistrationDialog({
	event,
	eventConfig,
	showLocation = false,
}: PostRegistrationDialogProps) {
	const [open, setOpen] = useQueryState('post-registration', parseAsBoolean)
	const color = eventConfig?.accentColor
	const bgColor = eventConfig?.bgColor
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

	const colors = eventConfig
		? [
				eventConfig.titleColor,
				eventConfig.accentColor,
				eventConfig.textColor,
				eventConfig.btnColor,
				eventConfig.bgColor,
			].filter(c => Boolean(c))
		: undefined
	useEffect(() => {
		if (open) {
			confetti({
				particleCount: 200,
				origin: {
					x: 0.5,
					y: 0.25,
				},
				spread: 90,
				colors,
			})
		}
	}, [open, colors])

	return (
		<ResponsiveDialog
			open={open ?? false}
			onOpenChange={open => setOpen(open || null)}
		>
			<ResponsiveDialogContent>
				<ResponsiveDialogTitle>
					<h2>You're registered!</h2>
				</ResponsiveDialogTitle>
				<div className="flex items-center gap-x-3">
					<Calendar
						date={event.startDate}
						tz={event.timezone}
						color={color}
						bgColor={bgColor}
						className="shrink-0"
					/>
					<div className="flex flex-col">
						{sameDay ? (
							<>
								<p
									className="text-base font-heading uppercase font-semibold text-left"
									style={{color: color ?? ''}}
									suppressHydrationWarning
								>
									{formattedStartDate}
								</p>
								<div className="flex items-center gap-1">
									<p
										className="text-sm text-muted-foreground font-heading uppercase font-semibold text-left"
										style={{color: color ? lightenHexColor(color, 30) : ''}}
										suppressHydrationWarning
									>{`${formattedStartTime} - ${formattedEndTime} ${getAbbreviation(event.timezone)}`}</p>
								</div>
							</>
						) : (
							<>
								<p
									className="text-base font-heading uppercase font-semibold text-left"
									style={{color: color ?? ''}}
									suppressHydrationWarning
								>
									{formattedStartDate}
								</p>
								<div className="flex items-center gap-1">
									<p
										className="text-sm text-muted-foreground font-heading uppercase font-semibold text-left"
										style={{color: color ? lightenHexColor(color, 10) : ''}}
										suppressHydrationWarning
									>{`${formattedStartTime} - ${formattedEndDate}, ${formattedEndTime} ${getAbbreviation(event.timezone)}`}</p>
								</div>
							</>
						)}
					</div>
				</div>
				<div className="text-left">
					<h3 className="text-base normal-case font-body font-medium">
						Add to Calendar
					</h3>
					<p className="text-xs text-muted-foreground">Pick yours below.</p>
				</div>
				<div className="flex flex-col gap-y-2">
					{calendarLinks.map(({name, to, Icon}) => (
						<Link
							key={to}
							to={to}
							target="_blank"
							rel="noreferrer"
							className={cn(
								buttonVariants({variant: 'default'}),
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
				</div>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
