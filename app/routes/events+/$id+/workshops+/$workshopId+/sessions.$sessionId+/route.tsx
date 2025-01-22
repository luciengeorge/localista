import {invariantResponse} from '@epic-web/invariant'
import {
	Clock01Icon,
	Delete02Icon,
	GridIcon,
	MoreVerticalCircle01Icon,
	PencilEdit01Icon,
	PlayIcon,
	QrCodeIcon,
	StopIcon,
	Tick01Icon,
	UserIcon,
} from '@hugeicons/react'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {
	Link,
	Outlet,
	useFetcher,
	useLoaderData,
	useLocation,
	useNavigate,
} from '@remix-run/react'
import {UsersIcon} from 'lucide-react'
import {useQueryState} from 'nuqs'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {z} from 'zod'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {GuestQRScanner} from '~/components/guest_qr_scanner'
import {H1} from '~/components/h1'
import {SearchForm} from '~/components/search_form'
import {Button} from '~/components/ui/button'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {Sheet, SheetContent} from '~/components/ui/sheet'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {WorkshopGuestCard} from '~/components/workshop_guest_card'
import {useIsMobile} from '~/hooks/use_mobile'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggleGuest'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getGuests} from '~/utils/guests.server'
import {cn, formatDateTime, formatTimeDuration} from '~/utils/misc'

export const WorkshopSessionCreateSchema = z.object({
	workshopId: z.string(),
	hostId: z.string().nullable().optional(),
	plannedStartTime: z.string().nullable().optional(),
	plannedEndTime: z.string().nullable().optional(),
})

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({
		session,
		sessionNumber,
	}: {
		session: LoaderReturnType['session']
		sessionNumber: LoaderReturnType['sessionNumber']
	}) =>
		`${session.workshop.title.length > 15 ? session.workshop.title.slice(0, 15) + '...' : session.workshop.title} - Session ${sessionNumber}`,
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const url = new URL(request.url)
	const sessionNumber = url.searchParams.get('number') ?? '1'
	const searchQuery = url.searchParams.get('q') ?? ''
	const filterAttending = url.searchParams.get('filter') === 'attending'

	const {workshopId, sessionId} = params
	invariantResponse(sessionId, 'Session ID is required', {status: 400})
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId, workshop: {id: workshopId, event: {clientId}}},
		select: {
			id: true,
			plannedStartTime: true,
			plannedEndTime: true,
			startedAt: true,
			endedAt: true,
			workshop: {
				select: {
					id: true,
					title: true,
					event: {
						select: {
							id: true,
							endDate: true,
							cancelledAt: true,
							_count: {
								select: {
									guests: true,
								},
							},
						},
					},
				},
			},
			host: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
				},
			},
			attendances: {
				select: {
					id: true,
					guest: {
						select: {
							id: true,
							contact: {
								select: {
									id: true,
									firstName: true,
									lastName: true,
									email: true,
									image: {
										select: {
											id: true,
											variants: {
												select: {
													url: true,
												},
											},
										},
									},
								},
							},
						},
					},
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const eventCancelled = session.workshop.event.cancelledAt !== null

	const sessionStarted = session.startedAt !== null
	const sessionEnded = session.endedAt !== null
	const eventEnded =
		new Date().getTime() > new Date(session.workshop.event.endDate).getTime()
	const sessionInProgress = sessionStarted && !sessionEnded
	const sessionDuration = session.startedAt
		? session.endedAt
			? session.endedAt.getTime() - session.startedAt.getTime()
			: new Date().getTime() - session.startedAt.getTime()
		: 0

	const clientUsers = await prisma.user.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	const {guests} = await getGuests({
		eventId: session.workshop.event.id,
		searchQuery,
	})

	const mappedGuests: ((typeof guests)[number] & {attending: boolean})[] =
		guests.map(guest => ({
			...guest,
			attending: session.attendances.some(
				attendance => attendance.guest.id === guest.id,
			),
		}))

	return {
		session,
		clientUsers,
		guests: filterAttending
			? mappedGuests.filter(g => g.attending)
			: mappedGuests,
		attendingGuests: guests.filter(guest =>
			session.attendances.some(attendance => attendance.guest.id === guest.id),
		),
		sessionNumber,
		sessionStarted,
		sessionInProgress,
		sessionEnded,
		eventEnded,
		sessionDuration,
		eventCancelled,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	await validatePostRequest(request)
	const {sessionId} = params

	const session = await prisma.workshopSession.findUnique({
		where: {
			id: sessionId,
			workshop: {event: {clientId}},
		},
		select: {
			workshop: {
				select: {
					id: true,
					event: {
						select: {
							id: true,
						},
					},
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	await prisma.workshopSession
		.delete({where: {id: sessionId}})
		.catch(async () => {
			throw data(
				{status: 'error', result: 'Error deleting session'},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: 'Error deleting session',
					}),
				},
			)
		})

	const eventId = session.workshop.event.id
	const workshopId = session.workshop.id

	return await redirectWithToast(
		`/events/${eventId}/workshops?workshop=${workshopId}`,
		{
			status: 'success',
			description: `Session deleted`,
		},
	)
}

export default function SessionRoute() {
	const [searchQuery] = useQueryState('q')
	const [tab, setTab] = useQueryState('tab')
	const [filter, setFilter] = useQueryState('filter')
	const {
		session,
		sessionStarted,
		sessionInProgress,
		sessionEnded,
		eventEnded,
		guests,
		sessionNumber,
		sessionDuration,
		eventCancelled,
		attendingGuests,
	} = useLoaderData<typeof loader>()
	const navigate = useNavigate()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()
	const [open, setOpen] = useState(pathname.includes('guests'))

	useEffect(() => {
		setOpen(pathname.includes('guests'))
	}, [pathname])
	const sessionDurationLive = useRef(sessionDuration)
	const csrfToken = useAuthenticityToken()

	const [qrScannerOpen, setQrScannerOpen] = useState(false)

	useEffect(() => {
		if (sessionInProgress) {
			const interval = setInterval(() => {
				sessionDurationLive.current = sessionDurationLive.current + 15000
			}, 15000)

			return () => clearInterval(interval)
		}
	}, [sessionInProgress])

	useEffect(() => {
		setOpen(pathname.includes('guests'))
	}, [pathname])

	const sessionStartEndFetcher = useFetcher<typeof action>()
	async function sessionStartEndSubmit() {
		if (sessionStartEndFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			sessionStartEndFetcher.submit(formData, {
				action: `/api/workshop_sessions/${session.id}/startEnd`,
				method: 'POST',
			})
		}
	}

	const deleteFetcher = useFetcher<typeof action>()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>()

	async function toggleGuestAttendance(guestId: string) {
		if (guestAttendanceFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('guestId', guestId)
			guestAttendanceFetcher.submit(formData, {
				action: `/api/workshop_sessions/${session.id}/toggleGuest`,
				method: 'POST',
			})
		}
	}

	const processGuestIdScan = useCallback(
		function (guestId: string | null) {
			const guestIdRegexp = /^c[0-9a-zA-Z]{24}$/ // ? Prisma cuid() regexp
			if (
				guestId &&
				guestIdRegexp.test(guestId) &&
				guestAttendanceFetcher.state === 'idle'
			) {
				const formData = new FormData()
				formData.append('csrf', csrfToken)
				formData.append('guestId', guestId)
				formData.append('scan', 'true')
				guestAttendanceFetcher.submit(formData, {
					action: `/api/workshop_sessions/${session.id}/toggleGuest`,
					method: 'POST',
				})
			}
		},
		[guestAttendanceFetcher, csrfToken, session.id],
	)

	async function deleteSubmit() {
		if (deleteFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			deleteFetcher.submit(formData, {
				method: 'POST',
			})
		}
	}

	return (
		<>
			<div className="flex items-center justify-between">
				<H1>
					{session.workshop.title} - Session {sessionNumber}
				</H1>
				<div className="flex items-center gap-x-2">
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								className="px-0"
								onClick={() => setQrScannerOpen(true)}
							>
								<QrCodeIcon className="w-[32px] h-auto aspect-square text-primary" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>Use Guest Pass Scanner</TooltipContent>
					</Tooltip>

					<Tooltip>
						<TooltipTrigger>
							<DropdownMenu>
								<DropdownMenuTrigger>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="p-0 hover:bg-accent group focus:outline-none text-xs"
									>
										<span className="sr-only">options</span>
										<MoreVerticalCircle01Icon className="size-6" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent>
									<DropdownMenuItem
										asChild
										className="w-full flex items-center justify-between"
									>
										<Link
											to={`/events/${session.workshop.event.id}/workshops/${session.workshop.id}/sessions/${session.id}/edit?number=${sessionNumber}&workshop=${session.workshop.id}&tab=${tab ?? 'guests'}`}
										>
											<span>Edit</span>
											<PencilEdit01Icon className="size-4" />
										</Link>
									</DropdownMenuItem>
									<DropdownMenuItem asChild>
										<ConfirmDialog
											title="Delete Session?"
											description="Are you sure you want to delete this workshop session? This action
                  is permanent and cannot be undone."
											variant="destructive"
											onConfirm={deleteSubmit}
										>
											<Button
												variant="ghost"
												type="button"
												className="!text-destructive w-full flex items-center justify-between px-2 py-1.5"
											>
												<span>Delete</span>
												<Delete02Icon className="size-4" />
											</Button>
										</ConfirmDialog>
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</TooltipTrigger>
						<TooltipContent align="start">View options</TooltipContent>
					</Tooltip>
				</div>
			</div>

			<div className="flex flex-col md:flex-row md:items-center gap-y-2 gap-x-4">
				<div className="flex items-center gap-x-2">
					<UserIcon className="size-4 text-secondary" />
					<p className="text-xs text-foreground">
						<span className="text-xs text-secondary">Host: </span>
						{session.host
							? `${session.host.firstName} ${session.host.lastName}`
							: 'Not assigned'}
					</p>
				</div>
				<div className="flex sm:items-center gap-x-2">
					<Clock01Icon className="size-4 text-secondary" />
					<div className="flex flex-col sm:flex-row sm:items-center gap-x-2">
						{sessionInProgress && session.startedAt ? (
							<p className="text-xs text-foreground">
								<span className="text-xs text-secondary">Started at: </span>
								{formatDateTime(session.startedAt, {compact: true})} (
								{formatTimeDuration(sessionDuration)})
							</p>
						) : sessionEnded && session.startedAt && session.endedAt ? (
							<>
								<p className="text-xs text-foreground">
									<span className="text-xs text-secondary">Started: </span>
									{formatDateTime(session.startedAt, {compact: true})}
								</p>
								<span className="hidden sm:block"> - </span>
								<p className="text-xs text-foreground">
									<span className="text-xs text-secondary">Ended: </span>
									{formatDateTime(session.endedAt, {compact: true})} (
									{formatTimeDuration(sessionDuration)})
								</p>
							</>
						) : session.plannedStartTime ? (
							<>
								<p className="text-xs text-foreground">
									<span className="text-xs text-secondary">Starts: </span>
									{formatDateTime(session.plannedStartTime, {
										compact: true,
									})}
								</p>
								{' - '}
								{session.plannedEndTime ? (
									<p className="text-xs text-foreground">
										<span className="text-xs text-secondary">Ends: </span>
										{formatDateTime(session.plannedEndTime, {
											compact: true,
										})}
									</p>
								) : (
									<p className="text-xs">No end time set</p>
								)}
							</>
						) : (
							<p className="text-xs">No start time set</p>
						)}
					</div>
				</div>
			</div>

			<div className="w-full py-4 border-b">
				{sessionInProgress ? (
					<ConfirmDialog
						variant="destructive"
						title="End Session?"
						description="Are you sure you want to end this session?"
						onConfirm={sessionStartEndSubmit}
					>
						<Button
							type="button"
							variant="destructive"
							disabled={sessionStartEndFetcher.state !== 'idle'}
							className="w-full max-w-md"
						>
							<span>End Session</span>
							<StopIcon />
						</Button>
					</ConfirmDialog>
				) : !sessionStarted ? (
					<ConfirmDialog
						variant="primary"
						title="Start Session?"
						description="Are you sure you want to start this session?"
						onConfirm={sessionStartEndSubmit}
					>
						<Button
							type="button"
							variant="primary"
							disabled={sessionStartEndFetcher.state !== 'idle' || eventEnded}
							className="w-full max-w-md"
						>
							<span className="flex items-center gap-x-3">
								<span>{eventEnded ? 'Event Ended' : 'Start Session'}</span>
								{eventEnded ? null : <PlayIcon />}
							</span>
						</Button>
					</ConfirmDialog>
				) : (
					<Button
						type="button"
						variant="primary"
						disabled={true}
						className="w-full max-w-md"
					>
						<span>Session Ended</span>
						<Tick01Icon />
					</Button>
				)}
			</div>

			<Tabs
				value={tab ?? 'guests'}
				onValueChange={newTab => setTab(newTab || null)}
			>
				<TabsList className="bg-transparent flex items-center justify-start flex-nowrap h-auto">
					<TabsTrigger value="guests">Guests</TabsTrigger>
					<TabsTrigger value="overview">Overview</TabsTrigger>
				</TabsList>
				<ScrollArea className="flex flex-col w-full h-1/2 flex-grow mt-2">
					<TabsContent value="guests" className="px-2">
						<div className="flex flex-col md:flex-row md:items-center gap-x-2">
							<div className="flex-[2] mb-4">
								<SearchForm showClearButton placeholder="Search for a guest" />
							</div>
							<div className="flex-[1] flex flex-col sm:flex-row sm:items-center gap-y-2 gap-x-4 mb-4">
								<Select
									value={filter ?? 'all'}
									onValueChange={newValue =>
										setFilter(newValue !== 'all' ? newValue : null)
									}
								>
									<SelectTrigger className="!border-muted !outline-none !ring-0">
										<SelectValue placeholder="Filter by" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">All</SelectItem>
										<SelectItem value="attending">
											{sessionEnded ? 'Attended' : 'Attending'}
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						{guests.length > 0 ? (
							<div className="flex flex-col mb-1 gap-3">
								{guests.map(guest => (
									<WorkshopGuestCard
										key={guest.id}
										guest={guest}
										eventId={session.workshop.event.id}
										workshopId={session.workshop.id}
										sessionId={session.id}
										sessionEnded={sessionEnded}
										attending={session.attendances.some(
											attendance => attendance.guest.id === guest.id,
										)}
										disabled={guestAttendanceFetcher.state !== 'idle'}
										toggleGuestAttendance={toggleGuestAttendance}
									/>
								))}
							</div>
						) : (
							<div>
								<p className="text-center">
									No guests{' '}
									{filter === 'attending'
										? sessionEnded
											? 'attended'
											: 'attending'
										: 'found'}
								</p>
								{filter === 'attending' ? (
									<p className="text-center text-xs text-secondary mt-1">
										{searchQuery ? 'try adjusting your search or ' : ''}
										<button
											type="button"
											className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
											onClick={() => setFilter(null)}
										>
											mark some guests as{' '}
											{sessionEnded ? 'attended' : 'attending'}
										</button>{' '}
										to see them here
									</p>
								) : (
									<p className="text-center text-xs text-secondary mt-1">
										{searchQuery ? 'try adjusting your search or ' : ''}
										<Link
											to={`/events/${session.workshop.event.id}/guests`}
											className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
										>
											add some guests to your event
										</Link>{' '}
										to see them here
									</p>
								)}
							</div>
						)}
					</TabsContent>
					<TabsContent value="overview" className="px-2">
						<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5">
							<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
								<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
									<CardTitle className="text-sm font-medium">
										Session Number
									</CardTitle>
									<GridIcon />
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{sessionNumber}</div>
								</CardContent>
							</Card>
							<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
								<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
									<CardTitle className="text-sm font-medium">
										Session Duration
									</CardTitle>
									<Clock01Icon />
								</CardHeader>
								<CardContent>
									<div
										className={cn('text-2xl font-bold', {
											'text-muted-foreground': !sessionEnded,
										})}
									>
										{sessionEnded ? formatTimeDuration(sessionDuration) : 'N/A'}
									</div>
								</CardContent>
							</Card>
							<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
								<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
									<CardTitle className="text-sm font-medium">
										Attendance
									</CardTitle>
									<UsersIcon />
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">
										{attendingGuests.length}
									</div>
								</CardContent>
							</Card>
						</div>
					</TabsContent>
				</ScrollArea>
			</Tabs>
			<GuestQRScanner
				open={qrScannerOpen}
				close={() => setQrScannerOpen(false)}
				onScan={processGuestIdScan}
			/>
			<Sheet
				open={open}
				onOpenChange={open => {
					if (!open) {
						navigate(
							`/events/${session.workshop.event.id}/workshops/${session.workshop.id}/sessions/${session.id}`,
							{
								preventScrollReset: true,
							},
						)
					}
				}}
			>
				<SheetContent
					className="rounded-t-3xl md:rounded-none height-98 md:fullscreen flex flex-col"
					side={isMobile ? 'bottom' : 'right'}
					forceMount
				>
					<Outlet />
				</SheetContent>
			</Sheet>
			<EventFloatingMenu
				eventId={session.workshop.event.id}
				guestCount={session.workshop.event._count.guests}
				cancelled={eventCancelled}
			/>
		</>
	)
}
