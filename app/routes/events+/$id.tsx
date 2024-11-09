import {invariantResponse} from '@epic-web/invariant'
import {
	DashboardBrowsingIcon,
	Delete02Icon,
	PencilEdit01Icon,
	PinLocation03Icon,
	SquareArrowUpRightIcon,
	UserGroupIcon,
} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import {createMapLink} from 'create-map-link'
import {format, formatISO, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useState} from 'react'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {Calendar} from '~/components/calendar'
import {CalendarDropdown} from '~/components/calendar_dropdown'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EventActions} from '~/components/event_actions'
import {EventCountdown} from '~/components/event_countdown'
import {H1} from '~/components/h1'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENT_PATH_REGEX = /\/events\/(?<eventId>\w+)\/?.*/

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta &&
				!['og:title', 'description', 'og:description', 'og:url'].includes(
					meta.name as string,
				),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'description',
			property: 'description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}`,
		},
	]
}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: calendarStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'

	const event = await prisma.event.findUnique({
		where: {id: id, clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
		},
		include: {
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
			_count: {
				select: {
					guests: true,
					templates: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {event, locale, apiKey: process.env.GOOGLE_MAPS_API_KEY}
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.event
		.delete({
			where: {id, clientId: client.id},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to delete the event',
			})
		})

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully deleted',
	})
}

export default function EventPDP() {
	const {event, locale} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const [imageLoaded, setImageLoaded] = useState(false)
	const address = event.address
		? formatAddress(event.address, {street: true})
		: null
	const cityAndCountry = event.address
		? `${event.address.city}, ${event.address.country}`
		: null
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const formatString = 'iiii, MMM do'
	const formattedStartDate = format(startDate, formatString)
	const formattedEndDate = format(endDate, formatString)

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
	const description = convert(event.description || '')
	const calendarEvent = {
		title: event.title,
		description: description,
		start: formatISO(event.startDate),
		end: formatISO(event.endDate),
		location: address || '',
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
		<>
			<div className="flex flex-col gap-10 mb-10">
				<div className="border p-6 rounded-xl flex flex-col gap-10">
					<div className="flex flex-col md:flex-row gap-y-2 items-center justify-between">
						<H1 className="shrink-0 order-2 md:order-1">{event.title}</H1>
						<div className="flex items-center w-full justify-end gap-3 order-1 md:order-2">
							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Link
											to="./edit"
											className={cn(
												buttonVariants({variant: 'link', size: 'icon'}),
												'px-0 bg-accent text-secondary-700 hover:text-primary',
											)}
										>
											<span className="sr-only">Edit</span>
											<PencilEdit01Icon className="size-6" />
										</Link>
									</TooltipTrigger>
									<TooltipContent>Edit event</TooltipContent>
								</Tooltip>
							</TooltipProvider>

							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Button
											type="button"
											variant="linkDestructive"
											size="icon"
											className="p-0 bg-accent flex items-center justify-center text-destructive group focus:outline-none text-xs"
											onClick={() => setOpen(true)}
										>
											<span className="sr-only">Delete</span>
											<Delete02Icon className="size-6" />
										</Button>
									</TooltipTrigger>
									<TooltipContent>Delete event</TooltipContent>
								</Tooltip>
							</TooltipProvider>

							<ConfirmDeleteDialog
								id={event.id}
								open={open}
								setOpen={setOpen}
								resource="event"
							/>
						</div>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-5 gap-10">
						<div className="flex flex-col md:col-span-3 gap-10 order-2 sm:order-1">
							<EventCountdown
								startDate={startDate}
								endDate={endDate}
								timezone={event.timezone}
							/>
							<div className="space-y-3">
								<div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-10">
									<div className="flex items-center gap-3">
										<Calendar date={event.startDate} tz={event.timezone} />
										<div className="flex flex-col justify-center">
											<p className="text-base font-semibold">
												{sameDay
													? formattedStartDate
													: `${formattedStartDate} - ${formattedEndDate}`}
											</p>
											<p className="text-base font-semibold">
												{formatTime(startDate, locale)} -{' '}
												{formatTime(endDate, locale)}{' '}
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
												<div className="flex items-center justify-center size-11 shrink-0 bg-accent border border-primary rounded-lg">
													<PinLocation03Icon
														className="size-5 text-primary"
														variant="solid"
													/>
												</div>
												<div className="flex flex-col">
													<div className="flex items-center gap-3">
														<span className="font-semibold text-base">
															{address}
														</span>
													</div>
													<span className="font-semibold text-base">
														{cityAndCountry}{' '}
														<SquareArrowUpRightIcon className="size-5 inline-block" />
													</span>
												</div>
											</Link>
										) : (
											<p className="italic">No address provided</p>
										)}
									</div>
								</div>
								<div className="flex flex-wrap items-center gap-3">
									<TooltipProvider>
										<Tooltip>
											<TooltipTrigger asChild>
												<Link
													to={
														event.externalLandingPageUrl ??
														`/events/p/${event.id}`
													}
													className={cn(
														buttonVariants({variant: 'default'}),
														'gap-3',
													)}
													target="_blank"
												>
													View event page
													<SquareArrowUpRightIcon className="size-4" />
												</Link>
											</TooltipTrigger>
											<TooltipContent>View event page</TooltipContent>
										</Tooltip>
									</TooltipProvider>
									<Link
										to={`/events/${event.id}/guestlist`}
										className={cn(
											buttonVariants({variant: 'default'}),
											'gap-3',
										)}
									>
										<span>Manage GuestList</span>
										<UserGroupIcon className="size-4" />
									</Link>
									<Link
										to={`/events/${event.id}/dashboard`}
										className={cn(
											buttonVariants({variant: 'default'}),
											'gap-3',
										)}
									>
										<span>View Dashboard</span>
										<DashboardBrowsingIcon className="size-4" />
									</Link>
									<CalendarDropdown calendarLinks={calendarLinks} />
								</div>
							</div>
							<div className="w-full border-b" />
							{event.description && convert(event.description) ? (
								<div
									className="prose prose-body lg:prose-xl [&>p]:leading-6"
									dangerouslySetInnerHTML={{
										__html: event.description,
									}}
								/>
							) : (
								<span className="italic text-secondary-700">
									No description provided
								</span>
							)}
						</div>
						<div className="order-1 sm:order-2 md:col-span-2">
							<div className="sticky top-0">
								<AspectRatio ratio={1 / 1}>
									{event.image?.variants[0]?.url ? (
										<div className="w-full h-full rounded-lg border">
											<img
												src={event.image.variants[0].url}
												alt={event.title}
												onLoad={() => setImageLoaded(true)}
												loading="lazy"
												className={cn(
													'w-full h-full object-cover object-center rounded-lg',
													{
														'animate-bg-pulse': !imageLoaded,
													},
												)}
											/>
										</div>
									) : (
										<div className="w-full h-full bg-secondary-100 border rounded-lg flex items-center justify-center">
											<LocalistaEnvelope className="size-1/4" />
										</div>
									)}
								</AspectRatio>
							</div>
						</div>
					</div>
				</div>
				<EventActions
					guestCount={event._count.guests}
					templateCount={event._count.templates}
				/>
			</div>
			<Outlet />
		</>
	)
}
