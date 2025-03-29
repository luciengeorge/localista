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
import {EventType, ReviewStatus} from '@prisma/client'
import {
	data,
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Link, Outlet, useFetcher, useLoaderData} from '@remix-run/react'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {UsersIcon} from 'lucide-react'
import {useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {z} from 'zod'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {EventFloatingMenu} from '~/components/events/event_floating_menu'
import {GuestCheckInScanner} from '~/components/guests/guests-list/guest-checkin-scanner'
import {SearchForm} from '~/components/search_form'
import {Button} from '~/components/ui/button'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {H1} from '~/components/ui/heading'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {WorkshopGuestCard} from '~/components/workshop_guest_card'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggleGuest'
import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {formatDateTime, formatTimeDuration} from '~/utils/date-time/date-time'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getGuests} from '~/utils/guests/guests.server'
import {cn} from '~/utils/misc/misc'
import {WorkshopTypeSchema} from '../../../route'

export const GUEST_ATTENDANCE_FETCHER_KEY = 'guest-attendance'

export const WorkshopSessionCreateSchema = z.object({
	workshopId: z.string(),
	hostId: z.string().nullable().optional(),
	plannedStartTime: z.string().nullable().optional(),
	plannedEndTime: z.string().nullable().optional(),
})

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({session}: {session: LoaderReturnType['session']}) =>
		`${session.workshop.title.length > 15 ? session.workshop.title.slice(0, 15) + '...' : session.workshop.title} - Session ${session.number}`,
}

export const links: LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
		user: {id: userId},
	} = await requireUser(request)

	const url = new URL(request.url)
	const searchQuery = url.searchParams.get('q') ?? ''

	const {workshopId, sessionId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)
	invariantResponse(sessionId, 'Session ID is required', {status: 400})
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const workshopSessionIdsOrdered = (
		await prisma.workshopSession.findMany({
			where: {
				workshopId,
			},
			select: {
				id: true,
			},
		})
	).map(s => s.id)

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
							waitlistEnabledAt: true,
							type: true,
							_count: {
								select: {
									guests: {
										where: {
											OR: [
												{
													event: {waitlistEnabledAt: {not: null}},
													reviewStatus: ReviewStatus.APPROVED,
												},
												{event: {waitlistEnabledAt: null}},
											],
										},
									},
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
	const eventEnded = false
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
		waitlistEnabledAt: session.workshop.event.waitlistEnabledAt,
		userId,
		isThirdPartyEvent: session.workshop.event.type === EventType.THIRD_PARTY,
	})

	const mappedGuests: ((typeof guests)[number] & {attending: boolean})[] =
		guests.map(guest => ({
			...guest,
			attending: session.attendances.some(
				attendance => attendance.guest.id === guest.id,
			),
		}))

	return {
		session: {
			...session,
			number: workshopSessionIdsOrdered.indexOf(session.id) + 1,
		},
		clientUsers,
		guests: mappedGuests,
		sessionStarted,
		sessionInProgress,
		sessionEnded,
		eventEnded,
		sessionDuration,
		eventCancelled,
		type,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	await validatePostRequest(request)
	const {sessionId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)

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
		`/events/${eventId}/${type}?workshop=${workshopId}`,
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
		guests,
		sessionDuration,
		type,
	} = useLoaderData<typeof loader>()

	const filteredGuests = guests.filter(
		guest => filter !== 'attending' || guest.attending,
	)

	const sessionDurationLive = useRef(sessionDuration)
	const csrfToken = useAuthenticityToken()

	const [qrScannerOpen, setQrScannerOpen] = useState(false)
	const [startEndConfirmOpen, setStartEndConfirmOpen] = useState(false)

	useEffect(() => {
		if (sessionInProgress) {
			const interval = setInterval(() => {
				sessionDurationLive.current = sessionDurationLive.current + 15000
			}, 15000)

			return () => clearInterval(interval)
		}
	}, [sessionInProgress])

	const sessionStartEndFetcher = useFetcher<typeof action>()
	async function sessionStartEndSubmit() {
		if (sessionStartEndFetcher.state === 'idle') {
			setStartEndConfirmOpen(false)
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			sessionStartEndFetcher.submit(formData, {
				action: `/api/workshop_sessions/${session.id}/startEnd`,
				method: 'POST',
			})
		}
	}

	const deleteFetcher = useFetcher<typeof action>()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>({
		key: GUEST_ATTENDANCE_FETCHER_KEY,
	})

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
		function (guestId: string | null, speedCheckinEnabled: boolean) {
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
				formData.append('speedCheckin', speedCheckinEnabled.toString())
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
					{session.workshop.title} - Session {session.number}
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

					<DropdownMenu>
						<Tooltip>
							<TooltipTrigger asChild>
								<DropdownMenuTrigger asChild>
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
							</TooltipTrigger>
							<TooltipContent align="start">View options</TooltipContent>
						</Tooltip>
						<DropdownMenuContent>
							<DropdownMenuItem
								asChild
								className="w-full flex items-center justify-between"
							>
								<Link
									to={`/events/${session.workshop.event.id}/${type}/${session.workshop.id}/sessions/${session.id}/edit?tab=${tab ?? 'guests'}`}
								>
									<span>Edit</span>
									<PencilEdit01Icon className="size-4" />
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem asChild>
								<ConfirmDialog
									title="Delete Session?"
									description={`Are you sure you want to delete this ${pluralize.singular(type)} session? This action
                  is permanent and cannot be undone.`}
									variant="destructive"
									onConfirm={deleteSubmit}
								>
									<Button
										type="button"
										variant="ghost"
										className="!text-destructive hover:bg-destructive/10 w-full flex items-center justify-between px-2 py-1.5 h-auto"
									>
										<span>Delete</span>
										<Delete02Icon className="size-4" />
									</Button>
								</ConfirmDialog>
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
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
				<ConfirmDialog
					open={startEndConfirmOpen}
					setOpen={setStartEndConfirmOpen}
					variant={sessionInProgress ? 'destructive' : 'primary'}
					title={sessionInProgress ? 'End Session?' : 'Start Session?'}
					description={
						sessionInProgress
							? 'Are you sure you want to end this session?'
							: 'Are you sure you want to start this session?'
					}
					onConfirm={sessionStartEndSubmit}
				/>
				{sessionInProgress || !sessionStarted ? (
					<Button
						type="button"
						variant={sessionInProgress ? 'destructive' : 'primary'}
						disabled={sessionStartEndFetcher.state !== 'idle'}
						onClick={() => setStartEndConfirmOpen(true)}
						className="w-full max-w-md"
					>
						<span>{sessionInProgress ? 'End Session' : 'Start Session'}</span>
						{sessionInProgress ? <StopIcon /> : <PlayIcon />}
					</Button>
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
					<TabsTrigger value="stats">Stats</TabsTrigger>
				</TabsList>
				<ScrollArea className="flex flex-col w-full flex-grow mt-2">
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
						{filteredGuests.length > 0 ? (
							<div className="flex flex-col mb-1 gap-3">
								{filteredGuests.map(guest => (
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
										workshopType={type}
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
					<TabsContent value="stats" className="px-2">
						<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5">
							<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
								<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
									<CardTitle className="text-sm font-medium">
										Session Number
									</CardTitle>
									<GridIcon />
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{session.number}</div>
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
										{guests.filter(g => g.attending).length}
									</div>
								</CardContent>
							</Card>
						</div>
					</TabsContent>
				</ScrollArea>
			</Tabs>
			<GuestCheckInScanner
				open={qrScannerOpen}
				close={() => setQrScannerOpen(false)}
				onScan={processGuestIdScan}
				fetcherKey={GUEST_ATTENDANCE_FETCHER_KEY}
			/>
			<Outlet />
			<EventFloatingMenu
				eventId={session.workshop.event.id}
				eventType={session.workshop.event.type}
				guestCount={session.workshop.event._count.guests}
				cancelled={!!session.workshop.event.cancelledAt}
				waitlistEnabled={!!session.workshop.event.waitlistEnabledAt}
			/>
		</>
	)
}
