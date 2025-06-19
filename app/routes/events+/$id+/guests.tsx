import {AddContactsSchema} from '@/components/contacts/contacts_bulk_actions'
import {CountAsync} from '@/components/count_async'
import {CRMViewSelect} from '@/components/crm_view_select'
import {EmptyState} from '@/components/empty-state'
import {GuestCheckInScanner} from '@/components/guests/guests-list/guest-checkin-scanner'
import {GuestsBulkActions} from '@/components/guests/guests-list/guests-bulk-actions'
import {EnrichmentCard} from '@/components/guests/guests-list/list-table/enrichment-card'
import {GuestCard} from '@/components/guests/guests-list/list-table/guest-card'
import {GuestsTable} from '@/components/guests/guests-list/list-table/guests-table'
import {PlusIcon} from '@/components/icons/plus_icon'
import {ScanIcon} from '@/components/icons/scan_icon'
import {Meeting} from '@/components/meeting'
import {CreateEnrichedGuestScanner} from '@/components/ocr/create-enriched-guest-scanner'
import {SearchForm} from '@/components/search-form'
import {Button, buttonVariants} from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {Label} from '@/components/ui/label'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
} from '@/components/ui/responsive-sheet'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import {Skeleton} from '@/components/ui/skeleton'
import {Switch} from '@/components/ui/switch'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {useIsMobile} from '@/hooks/use-mobile'
import {type action as columnsAction} from '@/routes/api+/events+/$id+/guests+/guestlistFields'
import {type action as checkInAction} from '@/routes/api+/guests+/check-in'
import {ContactForm} from '@/routes/contacts+/__contact_form'
import {upsertCommunicationTask} from '@/tasks/upsert-communication-task'
import {requireUser} from '@/utils/auth/auth.server'
import {CAMPAIGN_TEMPLATES} from '@/utils/communication/emails/schemas'
import {ViewSchema, getCrmViewCookieValue} from '@/utils/cookies/crmView'
import {
	createToastHeaders,
	redirectWithToast,
} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {getIsPaidEvent} from '@/utils/events/events.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {
	getGuestListColumnsOrder,
	getGuestlistFieldInfos,
	getGuests,
} from '@/utils/guests/guests.server'
import {chunk} from '@/utils/misc/array'
import {cn} from '@/utils/misc/misc'
import {oauthConnectionState} from '@/utils/oauth_connection.server'
import {TRIGGER_BATCH_SIZE_LIMIT} from '@/utils/providers/trigger.server'
import {mergeSearchParams} from '@/utils/web-http/web'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	ArrowDown01Icon,
	Calendar01Icon,
	CloudUploadIcon,
	CursorInWindowIcon,
	QrCodeIcon,
	ViewIcon,
	ViewOffIcon,
	type HugeiconsProps,
} from '@hugeicons/react'
import {
	Channel,
	EnrichmentStatus,
	EventType,
	ReviewStatus,
} from '@prisma/client'
import {captureException} from '@sentry/react-router'
import {capitalCase} from 'change-case'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {UsersIcon} from 'lucide-react'
import {createSerializer, parseAsBoolean, parseAsString} from 'nuqs'
import {Suspense, useCallback, useEffect, useState} from 'react'
import {
	Await,
	Outlet,
	data,
	redirect,
	useFetcher,
	useLocation,
	useNavigate,
	useSearchParams,
} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {toast} from 'sonner'
import {z} from 'zod'
import CopyIcon from '~/app/components/icons/copy-icon'
import PlusSignIcon from '~/app/components/icons/plus-sign-icon'
import {Link} from '~/app/components/ui/link'
import {ScrollArea} from '~/app/components/ui/scroll-area'
import {type Route} from './+types/guests'

export const CHECK_IN_FETCHER_KEY = 'check-in'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const TabsSchema = z.enum([
	'invited',
	'waitlist',
	'going',
	'notGoing',
	'checkedIn',
	'checkedOut',
	'rejected',
	'recentlyScanned',
	'bookedMeetings',
])

export const serialize = createSerializer({
	tab: parseAsString,
	detailsTab: parseAsString,
	q: parseAsString,
	redirectTo: parseAsString,
	scan: parseAsBoolean,
	showAllLeads: parseAsBoolean,
})

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export const meta: Route.MetaFunction = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? 'Guests for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Guests for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/guests`,
		},
	]
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {user, client} = await requireUser(request)
	const connectionState = await oauthConnectionState(client.id)
	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const url = new URL(request.url)
	const searchParams = url.searchParams

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
			cancelledAt: null,
		},
		select: {
			id: true,
			title: true,
			campaignSentAt: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			ticketCurrency: true,
			ticketPriceCents: true,
			type: true,
			_count: {
				select: {
					guests: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const ownedEvent = event.type === EventType.OWNED
	const isPaidEvent = getIsPaidEvent(event, client)
	const searchQuery = searchParams.get('q')
	const showAllLeads = searchParams.get('showAllLeads') === 'true'
	const tab =
		searchParams.get('tab') ??
		(ownedEvent ? TabsSchema.Values.invited : TabsSchema.Values.recentlyScanned)
	const currentTab = TabsSchema.safeParse(tab)
	if (
		!currentTab.success ||
		(currentTab.data === TabsSchema.Values.waitlist && !event.waitlistEnabledAt)
	) {
		throw redirect(`/events/${eventId}/guests?tab=${TabsSchema.Values.invited}`)
	}
	if (
		ownedEvent &&
		(currentTab.data === TabsSchema.Values.bookedMeetings ||
			currentTab.data === TabsSchema.Values.recentlyScanned)
	) {
		throw redirect(`/events/${eventId}/guests?tab=${TabsSchema.Values.invited}`)
	}
	if (
		!ownedEvent &&
		currentTab.data !== TabsSchema.Values.recentlyScanned &&
		currentTab.data !== TabsSchema.Values.bookedMeetings
	) {
		throw redirect(
			`/events/${eventId}/guests?tab=${TabsSchema.Values.recentlyScanned}`,
		)
	}

	const meetings = prisma.meeting
		.findMany({
			where: {
				meetingLink: {
					eventId: event.id,
					userId: user.id,
				},
			},
			select: {
				id: true,
				title: true,
				startTime: true,
				endTime: true,
				timezone: true,
				outcome: true,
				location: true,
				meetingParticipants: {
					select: {
						contact: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								company: {
									select: {
										id: true,
										name: true,
									},
								},
								guests: {
									select: {
										id: true,
									},
									where: {
										eventId: event.id,
									},
								},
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
			orderBy: {
				startTime: 'asc',
			},
		})
		.then(res => res)

	const bookedMeetingsCount = prisma.meeting
		.count({
			where: {
				meetingLink: {
					eventId: event.id,
					userId: user.id,
				},
			},
		})
		.then(res => res)

	const {
		guests,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
		recentlyScannedCount,
	} = await getGuests({
		eventId,
		waitlistEnabledAt: event.waitlistEnabledAt,
		searchQuery,
		showAllLeads,
		showCustomFields: true,
		tab: currentTab.data,
		userId: user.id,
		isThirdPartyEvent: !ownedEvent,
	})

	const enrichments =
		event.type === EventType.THIRD_PARTY
			? await prisma.enrichment.findMany({
					where: {
						eventId: event.id,
						guestScan: {
							guestId: null,
						},
						status: {
							in: [EnrichmentStatus.PENDING, EnrichmentStatus.FAILED],
						},
					},
					select: {
						id: true,
						firstName: true,
						lastName: true,
						companyName: true,
						companyPosition: true,
						eventId: true,
						status: true,
					},
				})
			: []

	const crmView = getCrmViewCookieValue?.(request)
	const guestListFieldInfos = await getGuestlistFieldInfos(eventId)
	const eventColumnOrder = await getGuestListColumnsOrder(eventId)

	guestListFieldInfos.sort(
		(a, b) =>
			eventColumnOrder.guestListColumnsOrder.indexOf(a.name) -
			eventColumnOrder.guestListColumnsOrder.indexOf(b.name),
	)

	const tabs = ownedEvent
		? [
				{
					value: 'invited',
					label: 'Invited',
				},
				...(event.waitlistEnabledAt
					? [
							{
								value: 'waitlist',
								label: 'Waitlist',
							},
						]
					: []),
				{
					value: 'going',
					label: 'Going',
				},
				{
					value: 'notGoing',
					label: 'Not Going',
				},
				{
					value: 'checkedIn',
					label: 'Checked-In',
				},
				{
					value: 'checkedOut',
					label: 'Checked-Out',
				},
				...(event.waitlistEnabledAt
					? [
							{
								value: 'rejected',
								label: 'Rejected',
							},
						]
					: []),
			]
		: [
				{value: 'recentlyScanned', label: 'Recently Scanned'},
				{value: 'bookedMeetings', label: 'Booked Meetings'},
			]

	return {
		connections:
			connectionState.status === 'success'
				? connectionState.connection
				: undefined,
		userId: user.id,
		eventId: event.id,
		guests,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
		recentlyScannedCount,
		bookedMeetingsCount,
		event,
		user,
		client,
		guestListFieldInfos,
		crmView,
		tabs,
		ownedEvent,
		meetings,
		enrichments,
		isPaidEvent,
	}
}

export async function action({request, params}: Route.ActionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
			cancelledAt: null,
		},
		select: {
			id: true,
			title: true,
			templates: {
				select: {
					id: true,
					channel: true,
				},
				where: {
					type: {in: CAMPAIGN_TEMPLATES},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const submission = parseWithZod(formData, {schema: AddContactsSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			}),
		})
	}

	const {ids, redirectTo} = submission.value
	const guestsPath = new RegExp(/^\/events\/(?<eventId>\w+)\/guests\/?$/)
	const guestsMatch = redirectTo?.match(guestsPath)
	const isGuestsPath = Boolean(guestsMatch)

	const contacts = await prisma.contact.findMany({
		where: {
			id: {
				in: ids,
			},
		},
		select: {
			id: true,
			preferredCommunicationChannel: true,
		},
	})

	const guests = await prisma.guest
		.createManyAndReturn({
			data: contacts.map(contact => ({
				contactId: contact.id,
				eventId,
				channel: Channel.EMAIL, // TODO: contact.preferredCommunicationChannel (when we support other channels),
				reviewStatus: ReviewStatus.APPROVED,
				reviewedAt: new Date(),
				reviewedById: user.id,
			})),
			select: {
				id: true,
				channel: true,
			},
			skipDuplicates: true,
		})
		.catch(async e => {
			captureException(e)
			throw await redirectWithToast('/contacts', {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			})
		})

	if (event.templates.length > 0 && guests.length > 0) {
		await Promise.all(
			event.templates.map(async template => {
				const filteredGuests = guests.filter(
					guest => guest.channel === template.channel,
				)
				const guestChunks = chunk<(typeof guests)[number]>(
					filteredGuests,
					TRIGGER_BATCH_SIZE_LIMIT,
				)

				return Promise.all(
					guestChunks.map(guestChunk =>
						upsertCommunicationTask.batchTrigger(
							guestChunk.map(guest => ({
								payload: {
									guestId: guest.id,
									templateId: template.id,
								},
							})),
						),
					),
				)
			}),
		)
	}

	const toast = {
		status: guests.length === 0 ? 'info' : 'success',
		title: guests.length === 0 ? 'No contacts added' : 'Contacts added',
		description:
			guests.length === 0
				? `Contacts are already on the guest list`
				: `${guests.length} guest${guests.length === 1 ? '' : 's'} added to your ${event.title} event`,
	} as const
	if (redirectTo && isGuestsPath) {
		return await redirectWithToast(`/events/${eventId}/guests`, toast)
	} else if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast)
	}

	return await redirectWithToast('/contacts', toast)
}

function useGuestListFieldInfos(
	guestListFieldInfos: LoaderReturnType['guestListFieldInfos'],
) {
	const fetcher = useFetcher<typeof columnsAction>({
		key: 'guests-field-toggle',
	})
	const intent = fetcher.formData?.get('intent')
	const field = fetcher.formData?.get('field')
	const localGuestListFieldInfos = [...guestListFieldInfos]
	const fieldIndex = localGuestListFieldInfos.findIndex(f => f.name === field)
	if (
		intent === 'hide' &&
		fieldIndex !== -1 &&
		localGuestListFieldInfos[fieldIndex]
	) {
		localGuestListFieldInfos[fieldIndex].hidden = true
		return localGuestListFieldInfos
	}
	if (
		intent === 'show' &&
		fieldIndex !== -1 &&
		localGuestListFieldInfos[fieldIndex]
	) {
		localGuestListFieldInfos[fieldIndex].hidden = false
		return localGuestListFieldInfos
	}
	return guestListFieldInfos
}

function GuestsInner({
	loaderData,
	currentTab,
	searchParams,
	updateSearchParams,
	crmView,
	query,
	emptyListAddGuestFlows,
	setSelectedGuestIds,
}: {
	loaderData: LoaderReturnType
	currentTab?: string | null
	query?: string | null
	crmView: 'list' | 'grid'
	searchParams: URLSearchParams
	updateSearchParams: (params: Record<string, string | null>) => void
	emptyListAddGuestFlows: EmptyGuestlistAddFlows[]
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const {guests, event, meetings, enrichments, isPaidEvent} = loaderData
	const isMobile = useIsMobile()
	const showAllLeads = searchParams.get('showAllLeads') === 'true'
	function toggleShowAllLeads() {
		updateSearchParams({showAllLeads: showAllLeads ? null : 'true'})
	}

	useEffect(() => {
		if (isMobile && showAllLeads) {
			updateSearchParams({showAllLeads: null})
		}
	}, [isMobile, showAllLeads, updateSearchParams])

	return (
		<div className="mt-4 flex grow">
			{!isMobile && currentTab === TabsSchema.Values.recentlyScanned ? (
				<div className="relative mb-2 flex items-center gap-x-2">
					<Switch
						checked={Boolean(showAllLeads)}
						onCheckedChange={() => toggleShowAllLeads()}
						className="my-0"
					/>
					<Label>Show all leads</Label>
				</div>
			) : null}
			{currentTab === TabsSchema.Values.bookedMeetings ? (
				<div className="flex flex-col gap-3">
					<Suspense
						fallback={Array.from({length: 5}).map((_, index) => (
							<Skeleton className="h-40 w-full" key={index} />
						))}
					>
						<Await resolve={meetings}>
							{meetings =>
								meetings?.length > 0 ? (
									meetings?.map(meeting => (
										<Meeting
											key={meeting.id}
											meeting={meeting}
											eventId={event.id}
										/>
									))
								) : (
									<EmptyState
										className="mx-auto"
										title="No meetings booked"
										description="You haven't booked any meetings for this event yet."
										icons={[Calendar01Icon]}
									/>
								)
							}
						</Await>
					</Suspense>
				</div>
			) : guests.length > 0 ? (
				<>
					{!isMobile && crmView === ViewSchema.Values.list ? (
						<GuestsTable setSelectedGuestIds={setSelectedGuestIds} />
					) : (
						<div className="relative !grid grow grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{enrichments.map(enrichment => (
								<EnrichmentCard
									key={`enrichment-${enrichment.id}`}
									enrichment={enrichment}
								/>
							))}
							{guests.map(guest => (
								<GuestCard
									key={`guest-card-${guest.id}`}
									guest={guest}
									waitlistEnabled={!!event.waitlistEnabledAt}
									eventType={event.type}
									isPaidEvent={isPaidEvent}
								/>
							))}
						</div>
					)}
				</>
			) : (currentTab === TabsSchema.Values.invited ||
					currentTab === TabsSchema.Values.recentlyScanned) &&
			  !query ? (
				<div className="mx-auto grid grid-cols-1 gap-6 md:grid-cols-3">
					{emptyListAddGuestFlows.map(flow => (
						<Card key={flow.id} className="flex flex-col">
							<CardHeader className="items-center">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-neutral-200 sm:mx-0">
									<flow.icon
										className="size-10 text-foreground"
										aria-hidden="true"
									/>
								</div>
							</CardHeader>
							<CardContent className="flex grow flex-col items-center">
								<h3>{flow.title}</h3>
								<p className="text-center text-xs">{flow.description}</p>
							</CardContent>
							<CardFooter className="justify-self-end">
								{'to' in flow ? (
									<Link
										to={flow.to}
										prefetch="intent"
										className="w-full !rounded-xl"
										variant="primary"
									>
										{flow.cta}
									</Link>
								) : 'onClick' in flow ? (
									<Button
										type="button"
										variant="primary"
										onClick={flow.onClick}
										className="w-full !rounded-xl"
									>
										{flow.cta}
									</Button>
								) : null}
							</CardFooter>
						</Card>
					))}
				</div>
			) : (currentTab === TabsSchema.Values.invited ||
					currentTab === TabsSchema.Values.recentlyScanned) &&
			  query ? (
				<div>
					<h2 className="mb-2 text-center text-muted-foreground">
						No Guests Found
					</h2>
					<div className="grid grid-cols-1 xl:grid-cols-12">
						<Card className="col-span-1 xl:col-span-6 xl:col-start-4">
							<CardHeader>
								<CardTitle className="px-1">Add a guest</CardTitle>
							</CardHeader>
							<CardContent>
								<ContactForm minimal />
							</CardContent>
						</Card>
					</div>
				</div>
			) : (
				<div className="flex grow flex-col items-center justify-center gap-10">
					<h2 className="text-center text-muted-foreground">No Guests Found</h2>
					<div className="grid grid-cols-1">
						<Card className="aspect-square">
							<CardHeader className="items-center">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
									<CursorInWindowIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
							</CardHeader>
							<CardContent className="flex flex-col items-center justify-center gap-10">
								<span>Add a guest</span>
							</CardContent>
							<CardFooter>
								<Link
									to={`./new${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
									className={cn(buttonVariants(), 'w-full')}
								>
									Add a guest
								</Link>
							</CardFooter>
						</Card>
					</div>
				</div>
			)}
		</div>
	)
}

export type EmptyGuestlistAddFlows = {
	id: string
	title: string
	description: string
	cta: string
	icon:
		| React.ComponentType<React.SVGProps<SVGSVGElement>>
		| React.ComponentType<HugeiconsProps>
} & ({to: string} | {onClick: () => void})

export default function Guests({loaderData}: Route.ComponentProps) {
	const {
		user,
		connections,
		event,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
		recentlyScannedCount,
		bookedMeetingsCount,
		tabs,
		ownedEvent,
		guestListFieldInfos,
	} = loaderData

	const {pathname} = useLocation()
	const isMobile = useIsMobile()
	const navigate = useNavigate()

	const defaultTab = ownedEvent
		? TabsSchema.Values.invited
		: TabsSchema.Values.recentlyScanned
	const [searchParams, setSearchParams] = useSearchParams()
	const query = searchParams.get('q')
	const currentTab = searchParams.get('tab') ?? defaultTab
	const showAllLeads = searchParams.get('showAllLeads')

	const updateSearchParams = useCallback(
		(params: Record<string, string | null>) => {
			setSearchParams(mergeSearchParams(searchParams, params))
		},
		[searchParams, setSearchParams],
	)

	const [showCopied, setShowCopied] = useState(false)
	function toggleShowCopied() {
		setShowCopied(true)
		setTimeout(() => {
			setShowCopied(false)
		}, 2000)
	}

	const emptyListAddGuestFlows: EmptyGuestlistAddFlows[] = [
		{
			id: 'copy-link',
			title: 'Copy link',
			description:
				'Guest will automatically be added to your guest list when they RSVP through your page.',
			onClick: () => {
				navigator.clipboard.writeText(
					`${window.location.origin}/events/p/${event.id}`,
				)
				toast.success('Event link copied to clipboard')
				toggleShowCopied()
			},
			cta: showCopied ? 'Copied' : 'Copy',
			icon: CopyIcon,
		},
		{
			id: 'upload-contacts',
			title: 'Upload Contacts',
			description: 'Upload a CSV file of your contacts.',
			to: `/import?eventId=${event.id}`,
			cta: 'Upload now',
			icon: CloudUploadIcon,
		},
		{
			id: 'add-manually',
			title: 'Add manually',
			description: 'Add guests one by one using our form.',
			to: `/events/${event.id}/guests/new?&redirectTo=${encodeURIComponent(`/events/${event.id}/guests`)}`,
			cta: 'Add now',
			icon: PlusSignIcon,
		},
		{
			id: 'add-from-contacts',
			title: 'Select contacts',
			description: 'Add guests from your contact list.',
			to: `/contacts?redirectTo=${encodeURIComponent(`/events/${event.id}/guests`)}`,
			cta: 'Select now',
			icon: UsersIcon,
		},
	]

	const [open, setOpen] = useState(
		!pathname.match(/^\/events\/(?<eventId>\w+)\/guests\/?$/),
	)
	const [crmView, setCrmView] = useState(loaderData.crmView)
	const [qrScannerOpen, setQrScannerOpen] = useState(false)
	const [createEnrichedOpen, setCreateEnrichedOpen] = useState(false)
	const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([])
	const csrfToken = useAuthenticityToken()

	const checkInFetcher = useFetcher<typeof checkInAction>({
		key: CHECK_IN_FETCHER_KEY,
	})
	const processGuestIdScan = useCallback(
		function (guestId: string | null, speedCheckinEnabled: boolean) {
			const guestIdRegexp = /^c[0-9a-zA-Z]{24}$/ // ? Prisma cuid() regexp
			if (
				guestId &&
				guestIdRegexp.test(guestId) &&
				checkInFetcher.state === 'idle'
			) {
				const formData = new FormData()
				formData.append('eventId', event.id ?? '')
				formData.append('guestId', guestId)
				formData.append('csrf', csrfToken)
				formData.append('speedCheckin', speedCheckinEnabled.toString())
				checkInFetcher.submit(formData, {
					method: 'POST',
					action: `/api/guests/check-in`,
					encType: 'multipart/form-data',
				})
			}
		},
		[checkInFetcher, csrfToken, event.id],
	)

	const aboutTabAvailableFields = useGuestListFieldInfos(
		guestListFieldInfos,
	).filter(
		f => !['photoUrl', 'firstName', 'lastName', 'email'].includes(f.name),
	)
	const fieldToggleFetcher = useAsyncFetcher<typeof columnsAction>({
		key: 'guests-field-toggle',
	})
	async function handleFieldToggle(field: string) {
		const show = aboutTabAvailableFields.find(f => f.name === field)?.hidden
		fieldToggleFetcher.submit(
			{field, intent: show ? 'show' : 'hide', csrf: csrfToken},
			{
				action: `/api/events/${event.id}/guests/guestlistFields`,
				method: 'POST',
			},
		)
	}

	function getTabCountPromise(tab: {value: string; label: string}) {
		switch (tab.value) {
			case TabsSchema.Values.invited:
				return invitedCount
			case TabsSchema.Values.waitlist:
				return waitlistCount
			case TabsSchema.Values.going:
				return goingCount
			case TabsSchema.Values.notGoing:
				return notGoingCount
			case TabsSchema.Values.checkedIn:
				return checkedInCount
			case TabsSchema.Values.checkedOut:
				return checkedOutCount
			case TabsSchema.Values.rejected:
				return rejectedCount
			case TabsSchema.Values.recentlyScanned:
				return recentlyScannedCount
			case TabsSchema.Values.bookedMeetings:
				return bookedMeetingsCount
			default:
				return null
		}
	}

	useEffect(() => {
		if (crmView === 'grid') {
			setSelectedGuestIds([])
		}
	}, [crmView])

	useEffect(() => {
		setOpen(!pathname.match(/^\/events\/(?<eventId>\w+)\/guests\/?$/))
	}, [pathname])

	return (
		<div className="flex w-full flex-col">
			<div>
				<h1 className="font-unbounded">Manage your guest list</h1>
				<h2 className="font-heading text-sm normal-case">
					Track RSVPs, update info, or fine-tune your guest list.
				</h2>
			</div>
			<div className="mt-4 flex h-full w-full grow flex-col">
				<div
					className={cn('flex w-full items-center justify-between', {
						hidden: isMobile,
					})}
				>
					<CRMViewSelect view={crmView} onViewChange={setCrmView} />
				</div>
				<div className="mb-2 mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<div className="relative grow after:absolute after:right-0 after:top-1/2 after:hidden after:h-3/5 after:w-px after:-translate-y-1/2 after:bg-border lg:pr-3 lg:after:block">
						<SearchForm
							showClearButton
							className="w-full min-w-[200px] max-w-lg"
							placeholder="Search for a guest"
						/>
					</div>

					<div className="flex grow items-center justify-between gap-3">
						<div
							className={cn(
								'relative flex grow after:absolute after:right-0 after:top-1/2 after:hidden after:h-3/5 after:w-px after:-translate-y-1/2 after:bg-border lg:pr-3 lg:after:block',
								{hidden: isMobile},
							)}
						>
							{crmView === ViewSchema.Values.list ? (
								<GuestsBulkActions
									user={user}
									connection={connections}
									event={event}
									crmView={crmView}
									selectedGuestIds={selectedGuestIds}
									clearSelectedGuestIds={() => setSelectedGuestIds([])}
								/>
							) : (
								<ScrollArea className="grow" dir="ltr" hideOverflow={false}>
									<div className="relative flex items-center gap-x-2">
										{tabs.map(tab => (
											<Link
												key={tab.value}
												to={`?${mergeSearchParams(searchParams, {tab: tab.value})}`}
												prefetch="intent"
												variant="default-rounded"
												className={cn({
													'!border-foreground !bg-accent text-accent-foreground':
														tab.value === currentTab,
												})}
											>
												<div className="flex items-center gap-x-2">
													{tab.label}
													<CountAsync promise={getTabCountPromise(tab)} />
												</div>
											</Link>
										))}
									</div>
								</ScrollArea>
							)}
						</div>
						<div
							className={cn('flex flex-shrink-0 items-center gap-x-2', {
								hidden: !isMobile,
							})}
						>
							<Tooltip>
								<TooltipTrigger asChild>
									<Button
										type="button"
										variant="default"
										onClick={() => {
											ownedEvent
												? setQrScannerOpen(true)
												: setCreateEnrichedOpen(true)
										}}
										className="w-fit"
									>
										<ScanIcon className="size-5 stroke-[5px] text-primary" />
										Scan {ownedEvent ? 'Pass' : 'Lead'}
									</Button>
								</TooltipTrigger>
								<TooltipContent>Use the Guest Pass Scanner</TooltipContent>
							</Tooltip>
							<Tooltip>
								<TooltipTrigger asChild>
									<Link
										to={`/events/${event.id}/guests/new`}
										className={cn(
											buttonVariants({variant: 'default', size: 'default'}),
											'w-fit',
										)}
									>
										<div className="flex items-center gap-x-2">
											<PlusIcon className="size-5" />
											Quick Add
										</div>
									</Link>
								</TooltipTrigger>
								<TooltipContent>Add a new guest manually</TooltipContent>
							</Tooltip>
						</div>
						<div
							className={cn('flex items-center gap-x-2', {
								hidden: !ownedEvent || isMobile,
							})}
						>
							<DropdownMenu>
								<Tooltip>
									<TooltipTrigger asChild>
										<DropdownMenuTrigger asChild>
											<Button
												type="button"
												size="icon"
												variant="default"
												className="!rounded-xl p-0"
											>
												<ViewIcon className="size-5" />
											</Button>
										</DropdownMenuTrigger>
									</TooltipTrigger>
									<TooltipContent>Change field visibility</TooltipContent>
								</Tooltip>

								<DropdownMenuContent align="end" className="h-96 max-w-xs">
									<div>
										<DropdownMenuLabel>
											Toggle field visibility
										</DropdownMenuLabel>
										<p className="px-2 text-xs text-muted-foreground">
											Control which fields appear when viewing a guest
										</p>
										<DropdownMenuSeparator />
									</div>
									<ScrollArea className="grow">
										{guestListFieldInfos.map(field => (
											<DropdownMenuItem
												asChild
												key={`${field.name}-${field.custom ? 'custom' : 'base'}`}
												className="flex w-full items-center gap-3 gap-x-3"
												onSelect={e => {
													e.preventDefault()
													handleFieldToggle(field.name)
												}}
											>
												<button type="button" data-value={field.name}>
													{field.hidden ? (
														<ViewOffIcon className="size-4" />
													) : (
														<ViewIcon className="size-4 text-primary" />
													)}
													{capitalCase(field.name)}
												</button>
											</DropdownMenuItem>
										))}
									</ScrollArea>
								</DropdownMenuContent>
							</DropdownMenu>
							<Tooltip>
								<TooltipTrigger asChild>
									<Button
										type="button"
										onClick={() => setQrScannerOpen(true)}
										size="icon"
										variant="default"
										className="!rounded-xl p-0"
									>
										<QrCodeIcon className="size-5" />
									</Button>
								</TooltipTrigger>
								<TooltipContent>Use Guest Pass Scanner</TooltipContent>
							</Tooltip>
						</div>

						{ownedEvent ? (
							<GuestCheckInScanner
								open={qrScannerOpen}
								close={() => setQrScannerOpen(false)}
								onScan={processGuestIdScan}
								fetcherKey={CHECK_IN_FETCHER_KEY}
							/>
						) : (
							<CreateEnrichedGuestScanner
								eventId={event.id}
								open={createEnrichedOpen}
								setOpen={setCreateEnrichedOpen}
							/>
						)}
					</div>
				</div>
				<div className="relative flex grow flex-col">
					{isMobile ? (
						<>
							<Select
								value={currentTab}
								onValueChange={newTab => updateSearchParams({tab: newTab})}
							>
								<SelectTrigger
									className="mb-2 h-auto w-full border-none bg-transparent shadow-none !outline-none !ring-0 [&>span]:text-3xl"
									icon={
										<ArrowDown01Icon
											type="standard"
											variant="stroke"
											className="size-10 text-foreground"
										/>
									}
								>
									<SelectValue placeholder="Select a tab" />
								</SelectTrigger>
								<SelectContent>
									{tabs.map(tab => (
										<SelectItem key={tab.value} value={tab.value}>
											{tab.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<GuestsInner
								loaderData={loaderData}
								query={query}
								crmView={crmView}
								currentTab={currentTab}
								emptyListAddGuestFlows={emptyListAddGuestFlows}
								searchParams={searchParams}
								updateSearchParams={updateSearchParams}
								setSelectedGuestIds={setSelectedGuestIds}
							/>
						</>
					) : (
						<GuestsInner
							loaderData={loaderData}
							query={query}
							crmView={crmView}
							currentTab={currentTab}
							emptyListAddGuestFlows={emptyListAddGuestFlows}
							searchParams={searchParams}
							updateSearchParams={updateSearchParams}
							setSelectedGuestIds={setSelectedGuestIds}
						/>
					)}
				</div>
			</div>

			<ResponsiveSheet
				open={open}
				onOpenChange={open => {
					if (!open) {
						navigate(
							`/events/${event.id}/guests?${serialize({
								q: query,
								tab: currentTab,
								showAllLeads: showAllLeads === 'true',
							})}`,
							{
								preventScrollReset: true,
							},
						)
					}
				}}
			>
				<ResponsiveSheetContent
					className="height-95 flex flex-col overflow-hidden md:!h-auto"
					forceMount
				>
					<Outlet />
				</ResponsiveSheetContent>
			</ResponsiveSheet>
		</div>
	)
}
