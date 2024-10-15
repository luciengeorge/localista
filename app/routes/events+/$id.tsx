import {invariantResponse} from '@epic-web/invariant'
import {
	AlarmClockIcon,
	ArrowDown01Icon,
	Delete02Icon,
	PencilEdit01Icon,
	PinLocation03Icon,
	SquareArrowUpRightIcon,
} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {google, ics, office365, outlook, yahoo} from 'calendar-link'
import confetti from 'canvas-confetti'
import {createMapLink} from 'create-map-link'
import {
	format,
	formatISO,
	isAfter,
	isBefore,
	isEqual,
	startOfDay,
} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {useEffect, useRef, useState} from 'react'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {Calendar} from '~/components/calendar'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {EventActions} from '~/components/event_actions'
import {H1} from '~/components/h1'
import {AppleIcon} from '~/components/icons/apple_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'
import EventConfigForm from './__event_config_form';
// TODO ^ I think we should organise these imports by group/category so easier to navigate (example groups: react / remix / prisma / utils / components / icons)

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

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

export default function EventDetails() {
	const {event, apiKey, locale} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
  const [customisePageModalOpen, setCustomisePageModalOpen] = useState<boolean>(false);
	const [imageLoaded, setImageLoaded] = useState(false)
	const [mapLoaded, setMapLoaded] = useState(false)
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
	const now = toZonedTime(new Date(), event.timezone)
	const running = isAfter(now, startDate) && isBefore(now, endDate)
	const past = isAfter(now, endDate)
	const countdown = startDate.getTime() - now.getTime()
	const ref = useRef<HTMLDivElement>(null)
	const days = Math.max(0, Math.floor(countdown / (1000 * 60 * 60 * 24)))
		.toString()
		.padStart(2, '0')
	const hours = Math.max(
		0,
		Math.floor((countdown % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
	)
		.toString()
		.padStart(2, '0')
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

	useEffect(() => {
		if (running && ref.current) {
			const rect = ref.current.getBoundingClientRect()
			confetti({
				particleCount: 200,
				origin: {
					x: (rect.left + rect.width) / window.innerWidth,
					y: (rect.top + rect.height * 4) / window.innerHeight,
				},
			})
		}
	}, [running])

	return (
		<>
			<div className="flex flex-col gap-10 mb-10">
				{past ? null : (
					<>
<<<<<<< HEAD
						<div className="flex items-center gap-3" ref={ref}>
							<AlarmClockIcon className="size-6 sm:size-8 md:size-10" />
							<h3>Countdown</h3>
=======
						<div
							className={cn(
								'flex items-center',
								past ? 'justify-end' : 'justify-between',
							)}
						>
							<div className="flex items-center gap-3" ref={ref}>
								<AlarmClockIcon className="size-6 sm:size-8 md:size-10" />
								<h3>Countdown</h3>
							</div>
              <div className="flex items-center gap-x-4">
                <div className='relative w-fit h-fit'>
                  <button
                    onClick={() => setCustomisePageModalOpen(!customisePageModalOpen)} // modal popup
                    className={cn(buttonVariants({variant: 'default'}), 'hidden sm:flex items-center gap-2')}
                  >
                    <span>
                      Configure event page
                    </span>
                    🖌️
                    {/* TODO paintbrush icon */}
                  </button>
                  <EventConfigForm
                    close={() => setCustomisePageModalOpen(false)}
                    className={`absolute z-[2] left-0 bottom-0 translate-y-[calc(100%+0.5rem)] transition-opacity
                               ${customisePageModalOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}/>
                </div>
                <Link
                  to={`/events/p/${event.id}`}
                  className={cn(
                    buttonVariants({variant: 'default'}),
                    'items-center gap-2 hidden sm:flex',
                  )}
                  target="_blank"
                >
                  See event page <SquareArrowUpRightIcon className="size-4" />
                </Link>
              </div>
              <div className="flex sm:hidden items-center gap-x-2">
                <button
                  onClick={() => false} // modal popup
                  className={cn(buttonVariants({variant: 'default'}), 'flex items-center gap-2')}
                >
                  🖌️
                  {/* TODO paintbrush icon */}
                </button>
                <Link
                  to={`/events/p/${event.id}`}
                  className={cn(
                    buttonVariants({variant: 'default'}),
                    'items-center gap-2 flex',
                  )}
                  target="_blank"
                >
                  <span className="sr-only">See event page</span>
                  <ViewIcon className="size-4" />
                </Link>
              </div>
>>>>>>> 39fb502 (temporary customise event page button)
						</div>
						<div className="max-w-3xl overflow-hidden">
							<div className="flex items-end gap-2">
								{days.split('').map((day, index) => (
									<div key={`${day}-${index}`} className="grow">
										<AspectRatio ratio={1 / 2}>
											<div
												className="bg-white/50 h-full rounded-md flex items-center justify-center"
												key={`${day}-${index}`}
											>
												<span className="text-5xl sm:text-7xl md:text-mega">
													{day}
												</span>
											</div>
										</AspectRatio>
									</div>
								))}
								<div className="grow">
									<AspectRatio ratio={1 / 2}>
										<div className="flex items-end justify-center h-full">
											<span className="text-lg sm:text-2xl md:text-3xl">
												Days
											</span>
										</div>
									</AspectRatio>
								</div>
								{hours.split('').map((hour, index) => (
									<div className="grow" key={`${hour}-${index}`}>
										<AspectRatio ratio={1 / 2}>
											<div
												className="bg-white/50 h-full rounded-md grow flex items-center justify-center"
												key={`${hour}-${index}`}
											>
												<span className="text-5xl sm:text-7xl md:text-mega">
													{hour}
												</span>
											</div>
										</AspectRatio>
									</div>
								))}
								<div className="grow">
									<AspectRatio ratio={1 / 2}>
										<div className="flex items-end justify-center h-full">
											<span className="text-lg sm:text-2xl md:text-3xl">
												Hours
											</span>
										</div>
									</AspectRatio>
								</div>
							</div>
						</div>
					</>
				)}
				<div className="border p-6 rounded-lg flex flex-col gap-10">
					<div className="flex items-center justify-between">
						<H1 className="shrink-0">{event.title}</H1>
						<div className="flex items-center w-full justify-end gap-3">
							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Link
											to={`/events/p/${event.id}`}
											className={cn(
												buttonVariants({variant: 'link', size: 'icon'}),
												'px-0 bg-white/50 text-secondary-700 hover:text-primary',
											)}
											target="_blank"
										>
											<span className="sr-only">See event page</span>
											<SquareArrowUpRightIcon />
										</Link>
									</TooltipTrigger>
									<TooltipContent>View event page</TooltipContent>
								</Tooltip>
							</TooltipProvider>
							<TooltipProvider>
								<Tooltip>
									<TooltipTrigger asChild>
										<Link
											to="./edit"
											className={cn(
												buttonVariants({variant: 'link', size: 'icon'}),
												'px-0 bg-white/50 text-secondary-700 hover:text-primary',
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
											className="px-0 bg-white/50 text-secondary-700 hover:text-destructive"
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
					<div className="grid grid-cols-1 md:grid-cols-2 gap-10">
						<div className="flex flex-col gap-4 justify-between order-2 sm:order-1">
							<div className="flex flex-col sm:flex-row sm:items-center gap-3">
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
										className="group-hover:text-primary flex flex-col sm:flex-row sm:items-center gap-3"
										to={mapLink}
									>
										<div className="flex items-center justify-center size-11 shrink-0 bg-white/50 border border-primary rounded-lg">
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
							<Popover>
								<PopoverTrigger
									className={cn(
										buttonVariants({variant: 'default'}),
										'w-max gap-3',
									)}
								>
									Add to Calendar <ArrowDown01Icon className="size-4" />
								</PopoverTrigger>
								<PopoverContent className="min-w-[180px]">
									{calendarLinks.map(({name, to, Icon}) => (
										<Link
											key={to}
											to={to}
											target="_blank"
											className={cn(
												buttonVariants({variant: 'link'}),
												'flex items-center gap-3 w-full text-left justify-start text-secondary-950 group hover:bg-background transition-all',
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
							<div className="border-b w-full h-0" />
							{event.description ? (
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

							{address ? (
								<div className="flex flex-col gap-3">
									<AspectRatio ratio={16 / 9}>
										<iframe
											name="google-map"
											title="google-map"
											className={cn('w-full h-full rounded-lg', {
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
							) : null}
						</div>
						<div className="order-1 sm:order-2">
							<div className="sticky top-0">
								<AspectRatio ratio={1 / 1}>
									{event.image?.variants[0]?.url ? (
										<div className="w-full h-full rounded-lg">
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
										<div className="w-full h-full bg-secondary-100 rounded-lg flex items-center justify-center">
											<LocalistaEnvelope className="size-1/4" />
										</div>
									)}
								</AspectRatio>
							</div>
						</div>
					</div>
				</div>
				<EventActions
					eventId={event.id}
					guestCount={event._count.guests}
					templateCount={event._count.templates}
				/>
			</div>
			<Outlet />
		</>
	)
}
