import {invariantResponse} from '@epic-web/invariant'
import {ChevronDownIcon} from '@heroicons/react/24/outline'
import {
	json,
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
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
import {useEffect, useRef, useState} from 'react'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {Calendar} from '~/components/calendar'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {AlarmClockIcon} from '~/components/icons/alarm_clock_icon'
import {AppleIcon} from '~/components/icons/apple_icon'
import {ContactsIcon} from '~/components/icons/contacts_icon'
import {DashboardSquareAddIcon} from '~/components/icons/dashboard_square_add_icon'
import {EditIcon} from '~/components/icons/edit_icon'
import {EyeIcon} from '~/components/icons/eye_icon'
import {GoogleCalendarIcon} from '~/components/icons/google_calendar_icon'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {MicrosoftIcon} from '~/components/icons/microsoft_icon'
import {OutlookIcon} from '~/components/icons/outlook_icon'
import {PencilEditIcon} from '~/components/icons/pencil_edit_icon'
import {PinLocationIcon} from '~/components/icons/pin_location_icon'
import {SendIcon} from '~/components/icons/send_icon'
import {SquareArrowUpRightIcon} from '~/components/icons/square_arrow_up_right_icon'
import {TrashIcon} from '~/components/icons/trash_icon'
import {YahooIcon} from '~/components/icons/yahoo_icon'
import {Task} from '~/components/task'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, formatTime, getAbbreviation} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'
import {TaskForm} from '../tasks+/__task_form'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: calendarStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client, user} = await requireUser(request)
	const acceptLanguage = request.headers.get('accept-language')
	const locale = acceptLanguage ? acceptLanguage.split(',')[0] : 'en-US'

	const event = await prisma.event.findUnique({
		where: {id: id, clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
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
			tasks: {
				where: {userId: user.id},
				select: {
					id: true,
					name: true,
					dueDate: true,
					user: {
						select: {
							id: true,
							name: true,
						},
					},
					eventId: true,
					status: true,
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

	return json({event, user, locale, apiKey: process.env.GOOGLE_MAPS_API_KEY})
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
	const {event, apiKey, locale, user} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const [dialogOpen, setDialogOpen] = useState(false)
	const [imageLoaded, setImageLoaded] = useState(false)
	const [mapLoaded, setMapLoaded] = useState(false)
	const address = event.address ? formatAddress(event.address) : null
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
	const calendarEvent = {
		title: event.title,
		description: event.description || '',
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
		<div className="flex flex-col gap-10">
			{past ? null : (
				<>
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
						<Link
							to={`/events/p/${event.id}`}
							className={cn(
								buttonVariants({variant: 'default'}),
								'items-center gap-2 sm:hidden flex',
							)}
							target="_blank"
						>
							<span className="sr-only">See event page</span>
							<EyeIcon className="size-4" />
						</Link>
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
					<h1 className="shrink-0">Event Details</h1>
					<div className="flex items-center w-full justify-end gap-3">
						<Link
							to="./edit"
							className={cn(buttonVariants({variant: 'link'}), 'px-0')}
						>
							<span className="sr-only">Edit</span>
							<EditIcon className="size-6" />
						</Link>
						<Button
							type="button"
							variant="linkDestructive"
							className="px-0"
							onClick={() => setOpen(true)}
						>
							<span className="sr-only">Delete</span>
							<TrashIcon className="size-6" />
						</Button>
						<ConfirmDeleteDialog
							id={event.id}
							open={open}
							setOpen={setOpen}
							resource="event"
						/>
					</div>
				</div>
				<div className="grid md:grid-cols-2 gap-10 relative">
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
										<PinLocationIcon className="size-5 text-primary" />
									</div>
									<div className="flex flex-col">
										<div className="flex items-center gap-3">
											<span className="font-semibold text-base">{address}</span>
										</div>
										<span className="font-semibold text-base">
											{event.address?.city}{' '}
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
								Add to Calendar <ChevronDownIcon className="size-4" />
							</PopoverTrigger>
							<PopoverContent className="min-w-[180px]">
								{calendarLinks.map(({name, to, Icon}) => (
									<Link
										key={to}
										to={to}
										target="_blank"
										className={cn(
											buttonVariants({variant: 'link'}),
											'flex items-center gap-3 w-full text-left justify-start text-secondary-950 group hover:bg-background',
										)}
										download={name === 'Apple'}
									>
										<Icon className="size-4 group-hover:fill-primary" />
										<span className="group-hover:text-primary">{name}</span>
									</Link>
								))}
							</PopoverContent>
						</Popover>
						<div className="border-b w-full h-0" />
						<div
							className="prose prose-body lg:prose-xl [&>p]:leading-6 [&>p]:text-justify"
							dangerouslySetInnerHTML={{
								__html: event.description || 'No description provided',
							}}
						/>

						{address ? (
							<div className="flex flex-col gap-3">
								<AspectRatio ratio={16 / 9}>
									<iframe
										name="google-map"
										title="google-map"
										className={cn('w-full h-full sticky rounded-lg', {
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
						<AspectRatio ratio={1 / 1}>
							{event.image?.variants[0]?.url ? (
								<div className="w-full h-full rounded-lg relative before:contents[''] before:absolute before:inset-0 before:z-10 before:w-full before:h-full before:bg-gradient-to-t before:from-black/40 before:to-black/40 before:rounded-lg">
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
			<div className="border p-6 rounded-lg flex flex-col gap-10">
				<h3 className="shrink-0">Actions</h3>
				<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
					<Link to="./guests">
						<Card className="flex flex-col justify-between">
							<CardHeader className="items-end">
								<Select defaultValue="not-started">
									<SelectTrigger className="max-w-[180px]">
										<SelectValue placeholder="Status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="not-started">Not Started</SelectItem>
										<SelectItem value="in-progress">In Progress</SelectItem>
										<SelectItem value="completed">Completed</SelectItem>
									</SelectContent>
								</Select>
							</CardHeader>
							<CardContent className="flex flex-col items-center justify-center gap-10">
								<div className="flex w-full flex-col items-center justify-center gap-6">
									<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
										<ContactsIcon
											className="size-10 text-primary"
											aria-hidden="true"
										/>
									</div>
									<h4 className="text-center">Guest List</h4>
								</div>
							</CardContent>
							<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
								Start building your guest list now
							</CardFooter>
						</Card>
					</Link>
					<Card className="flex flex-col justify-between">
						<CardHeader className="items-end">
							<Select defaultValue="not-started">
								<SelectTrigger className="max-w-[180px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="not-started">Not Started</SelectItem>
									<SelectItem value="in-progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="flex flex-col items-center justify-center gap-10">
							<div className="flex w-full flex-col items-center justify-center gap-6">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<PencilEditIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
								<h4 className="text-center">Templates</h4>
							</div>
						</CardContent>
						<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
							Share templates with your team
						</CardFooter>
					</Card>
					<Card className="flex flex-col justify-between">
						<CardHeader className="items-end">
							<Select defaultValue="not-started">
								<SelectTrigger className="max-w-[180px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="not-started">Not Started</SelectItem>
									<SelectItem value="in-progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="flex flex-col items-center justify-center gap-10 grow">
							<div className="flex w-full flex-col items-center justify-center gap-6">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<SendIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
								<h4 className="text-center">Campaign Builder</h4>
							</div>
						</CardContent>
						<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
							Invite your guests seamlessly
						</CardFooter>
					</Card>
				</div>
			</div>
			<div className="border p-6 rounded-lg flex flex-col gap-10">
				<div className="flex items-center justify-between">
					<h3 className="shrink-0">My Tasks</h3>
					{event.tasks.length > 0 ? (
						<Button onClick={() => setDialogOpen(true)}>New task</Button>
					) : null}
				</div>
				{event.tasks.length > 0 ? (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Due Date</TableHead>
								<TableHead>Owner</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>
									<div className="sr-only">actions</div>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{event.tasks.map(task => (
								<Task
									key={task.id}
									task={task}
									eventId={event.id}
									userId={user.id}
								/>
							))}
						</TableBody>
					</Table>
				) : (
					<div className="flex flex-col items-center justify-center">
						<div className="flex flex-col items-center justify-center bg-white/50 gap-6 p-20 rounded-xl shadow-sm border w-full md:w-1/2 lg:w-1/3">
							<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
								<DashboardSquareAddIcon
									className="size-10 text-primary"
									aria-hidden="true"
								/>
							</div>
							<Button onClick={() => setDialogOpen(true)}>
								Add a new task now
							</Button>
						</div>
					</div>
				)}
				<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
					<DialogContent>
						<DialogHeader className="flex-row items-center gap-3">
							<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
								<DashboardSquareAddIcon
									className="size-6 text-primary"
									aria-hidden="true"
								/>
							</div>
							<DialogTitle>Create a new task</DialogTitle>
						</DialogHeader>
						<TaskForm eventId={event.id} setOpen={setDialogOpen} />
					</DialogContent>
				</Dialog>
			</div>
		</div>
	)
}
