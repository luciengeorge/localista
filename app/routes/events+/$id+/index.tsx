import {invariantResponse} from '@epic-web/invariant'
import {
	Delete02Icon,
	PinLocation03Icon,
	SquareArrowUpRightIcon,
} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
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
import {DashboardIcon} from '~/components/icons/dashboard_icon'
import {EnvelopePlusIcon} from '~/components/icons/envelope_plus_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {MoreIcon} from '~/components/icons/more_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {PageIcon} from '~/components/icons/page_icon'
import {RocketIcon} from '~/components/icons/rocket_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {ShareEventDialog} from '~/components/share_event_dialog'
import {Button} from '~/components/ui/button'
import {Menubar, MenubarMenu, MenubarTrigger} from '~/components/ui/menubar'
import {Separator} from '~/components/ui/separator'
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
import {
	cn,
	formatTime,
	getAbbreviation,
	getLocaleFromRequest,
} from '~/utils/misc'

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

	const {client, user} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const event = await prisma.event.findUnique({
		where: {id, ...(user.admin ? {} : {clientId: client.id})},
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

	return {event, locale, client, apiKey: process.env.GOOGLE_MAPS_API_KEY}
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
	const [imageLoaded, setImageLoaded] = useState(false)
	const [open, setOpen] = useState(false)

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
			<ShareEventDialog />
			<div className="grid grid-cols-1 lg:grid-cols-8 gap-10">
				<div className="flex flex-col gap-3 col-span-1 lg:col-span-5 border p-6 rounded-xl ">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between max-w-full overflow-hidden text-ellipsis gap-3">
							<H1 className="mb-0 font-unbounded text-5xl text-ellipsis overflow-hidden text-nowrap">
								{event.title}
							</H1>
							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Button
											type="button"
											variant="link-destructive"
											size="icon"
											className="p-0 bg-accent text-destructive group focus:outline-none text-xs shrink-0"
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

						<div className="grid grid-cols-8 gap-3 h-min">
							<div
								className={cn(
									'flex flex-col gap-3 order-2 lg:order-1 col-span-8',
									{'lg:col-span-6': event.image?.variants[0].url},
								)}
							>
								<EventCountdown
									startDate={startDate}
									endDate={endDate}
									timezone={event.timezone}
								/>
								<div className="flex items-center gap-3">
									<Calendar
										date={event.startDate}
										tz={event.timezone}
										className="shrink-0"
									/>
									<div className="flex flex-col justify-center">
										<p className="text-base font-heading uppercase font-semibold">
											{sameDay
												? formattedStartDate
												: `${formattedStartDate} - ${formattedEndDate}`}
										</p>
										<p className="text-sm font-heading uppercase font-semibold">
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
											className="text-foreground group-hover:text-primary flex items-center gap-3"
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
												<span className="font-semibold text-sm">
													{cityAndCountry}{' '}
													<SquareArrowUpRightIcon className="size-5 inline-block" />
												</span>
											</div>
										</Link>
									) : (
										<p className="italic">No address provided</p>
									)}
								</div>
								<CalendarDropdown calendarLinks={calendarLinks} />
							</div>
							{event.image?.variants[0].url ? (
								<img
									src={event.image.variants[0].url}
									alt={event.title}
									onLoad={() => setImageLoaded(true)}
									loading="lazy"
									className={cn(
										'mx-auto border object-cover object-center rounded-lg col-span-8 lg:col-span-2 order-1 lg:order-2',
										{
											'animate-bg-pulse': !imageLoaded,
										},
									)}
								/>
							) : null}
						</div>
					</div>

					<div>
						<h2 className="font-semibold leading-7 text-primary mb-3 text-base">
							Description
						</h2>
						<Separator />
					</div>

					{event.description && convert(event.description) ? (
						<article
							className="prose prose-body lg:prose-xl [&>p]:leading-6 float-left"
							dangerouslySetInnerHTML={{
								__html: event.description,
							}}
						/>
					) : (
						<article className="italic text-secondary-700">
							No description provided
						</article>
					)}
				</div>
				<div className="order-1 sm:order-2 hidden lg:block lg:col-span-3">
					<EventActions eventId={event.id} guestCount={event._count.guests} />
				</div>
			</div>
			<Menubar className="sticky lg:hidden bottom-10 w-fit mx-auto items-start sm:space-x-3 shadow-xl">
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0">
						<Link
							to={`/events/p/${event.id}`}
							prefetch="intent"
							target="_blank"
							className="flex flex-col items-center justify-center gap-1 text-center"
						>
							<PageIcon className="fill-primary size-10" />
							<span className="text-xs">
								Preview <br /> RSVP
							</span>
						</Link>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger asChild className="px-0">
						<Link
							to={`/events/${event.id}/guests`}
							prefetch="intent"
							className="flex flex-col items-center justify-center gap-1 text-center"
						>
							<EnvelopePlusIcon className="fill-primary size-10" />
							<span className="text-xs">
								Guest <br /> List
							</span>
						</Link>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger
						asChild
						className="px-0"
						disabled={event._count.guests === 0}
					>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': event._count.guests === 0,
								},
							)}
						>
							{event._count.guests > 0 ? (
								<Link
									to={`/events/${event.id}/guests`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">Send invitations</span>
								</Link>
							) : null}
							<RocketIcon
								className={cn(
									'[&>path#fire]:fill-secondary-200 size-10',
									event._count.guests > 0 ? '[&>path#fire]:fill-primary' : null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										event._count.guests > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									Send <br /> invitations
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger
						asChild
						className="px-0"
						disabled={event._count.guests === 0}
					>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': event._count.guests === 0,
								},
							)}
						>
							{event._count.guests > 0 ? (
								<Link
									to={`/events/${event.id}/guestlist`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">In-Event tools</span>
								</Link>
							) : null}
							<MoreIcon
								className={cn(
									'fill-secondary-200 size-10',
									event._count.guests > 0 ? 'fill-primary' : null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										event._count.guests > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									In-event <br /> tools
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger
						asChild
						className="px-0"
						disabled={event._count.guests === 0}
					>
						<div
							className={cn(
								'relative flex flex-col justify-center items-center gap-1 text-center',
								{
									'cursor-not-allowed !opacity-50': event._count.guests === 0,
								},
							)}
						>
							{event._count.guests > 0 ? (
								<Link
									to={`/events/${event.id}/dashboard`}
									prefetch="intent"
									className="p-0 w-full absolute inset-0"
								>
									<span className="sr-only">In-Event tools</span>
								</Link>
							) : null}
							<DashboardIcon
								className={cn(
									'[&>path.graphLine]:stroke-white [&>path#background]:fill-secondary-200 size-10',
									event._count.guests > 0
										? '[&>path.graphLine]:stroke-white [&>path#background]:fill-primary'
										: null,
								)}
							/>
							<div className="flex flex-col justify-center">
								<span
									className={cn(
										'text-xs font-normal font-heading uppercase',
										event._count.guests > 0 ? 'group-hover:text-primary' : null,
									)}
								>
									Analytics <br /> Dashboard
								</span>
							</div>
						</div>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</>
	)
}
