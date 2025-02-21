import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Contact01Icon,
	CursorInWindowIcon,
	Download04Icon,
	File02Icon,
	ListViewIcon,
	QrCodeIcon,
	ViewIcon,
	ViewOffIcon,
} from '@hugeicons/react'
import {Channel, EventType, ReviewStatus} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {
	data,
	Link,
	Outlet,
	redirect,
	useFetcher,
	useLoaderData,
	useLocation,
	useNavigate,
} from '@remix-run/react'
import {capitalCase} from 'change-case'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {LayoutGridIcon} from 'lucide-react'
import {
	createSerializer,
	parseAsBoolean,
	parseAsString,
	useQueryState,
} from 'nuqs'
import {useCallback, useEffect, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {z} from 'zod'
import {AddContactsSchema} from '~/components/contacts_bulk_actions'
import {CountAsync} from '~/components/count_async'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {GuestCard} from '~/components/guest_card'
import {GuestQRScanner} from '~/components/guest_qr_scanner'
import {GuestsBulkActions} from '~/components/guests_bulk_actions'
import {GuestsTable} from '~/components/guests_table'
import {GridIcon} from '~/components/icons/grid_icon'
import {PlusIcon} from '~/components/icons/plus_icon'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {SearchForm} from '~/components/search_form'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
} from '~/components/ui/responsive-sheet'
import {TabsLink} from '~/components/ui/tabs'
import {ToggleGroup, ToggleGroupItem} from '~/components/ui/toggle-group'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as columnsAction} from '~/routes/api+/events+/$id+/guests+/guestlistFields'
import {type action as checkInAction} from '~/routes/api+/guests+/check-in'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
import {setAppsignalError} from '~/utils/appsignal.server'
import {chunk} from '~/utils/array'
import {requireUser} from '~/utils/auth.server'
import {
	CRM_VIEW_COOKIE_KEY,
	CRM_VIEW_COOKIE_MAX_AGE,
	getCrmViewCookieValue,
	ViewSchema,
} from '~/utils/cookies/crmView'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/emails/schemas'
import {validatePostRequest} from '~/utils/forms.server'
import {getGuestlistFieldInfos, getGuests} from '~/utils/guests.server'
import {cn} from '~/utils/misc'
import {TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/trigger.server'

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
])

export const serialize = createSerializer({
	tab: parseAsString,
	detailsTab: parseAsString,
	q: parseAsString,
	redirectTo: parseAsString,
	scan: parseAsBoolean,
})

export const handle = {
	breadcrumb: 'guests',
	actions: (data: LoaderReturnType) => {
		return data.event.type === EventType.OWNED
			? [
					{
						method: 'GET',
						to: `/events/${data.event.id}/communication`,
						label: 'manage communication',
					},
				]
			: []
	},
}

export const links: LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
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

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})
	const url = new URL(request.url)
	const searchParams = url.searchParams

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			...(user.admin ? {} : {clientId: client.id}),
			cancelledAt: null,
		},
		select: {
			id: true,
			title: true,
			campaignSentAt: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			type: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const searchQuery = searchParams.get('q')
	const tab = searchParams.get('tab') ?? TabsSchema.Values.invited
	const currentTab = TabsSchema.safeParse(tab)
	if (
		!currentTab.success ||
		(currentTab.data === TabsSchema.Values.waitlist && !event.waitlistEnabledAt)
	) {
		throw redirect(`/events/${eventId}/guests?tab=invited`)
	}
	const connections = await prisma.connection.findFirst({
		where: {
			clientId: client.id,
			providerName: {
				in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME],
			},
		},
	})

	const {
		guests,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
	} = await getGuests({
		eventId,
		waitlistEnabledAt: event.waitlistEnabledAt,
		searchQuery,
		tab: currentTab.data,
	})

	const crmView = getCrmViewCookieValue?.(request)
	const guestListFieldInfos = await getGuestlistFieldInfos(eventId)

	const tabs = [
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

	return {
		connections,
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
		event,
		user,
		guestListFieldInfos,
		crmView,
		tabs,
		crmViewMaxAge: CRM_VIEW_COOKIE_MAX_AGE,
		crmViewCookieKey: CRM_VIEW_COOKIE_KEY,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			...(user.admin ? {} : {clientId: client.id}),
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
			setAppsignalError(e)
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

function useGuestListFieldInfos() {
	const {guestListFieldInfos} = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof columnsAction>({
		key: 'guests-field-toggle',
	})
	const intent = fetcher.formData?.get('intent')
	const field = fetcher.formData?.get('field')
	const localGuestListFieldInfos = [...guestListFieldInfos]
	const fieldIndex = localGuestListFieldInfos.findIndex(f => f.name === field)
	if (intent === 'hide' && fieldIndex !== -1) {
		localGuestListFieldInfos[fieldIndex].hidden = true
		return localGuestListFieldInfos
	}
	if (intent === 'show' && fieldIndex !== -1) {
		localGuestListFieldInfos[fieldIndex].hidden = false
		return localGuestListFieldInfos
	}
	return guestListFieldInfos
}

export default function Guests() {
	const {
		guests,
		event,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
		user,
		crmView,
		crmViewMaxAge,
		crmViewCookieKey,
		tabs,
	} = useLoaderData<typeof loader>()
	const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([])
	const {pathname} = useLocation()
	const [view, setView] = useState(crmView)
	const [query] = useQueryState('q')
	const [qrScannerOpen, setQrScannerOpen] = useState(false)
	const ownedEvent = event.type === EventType.OWNED
	const isMobile = useIsMobile()
	const checkInFetcher = useFetcher<typeof checkInAction>({
		key: CHECK_IN_FETCHER_KEY,
	})
	const csrfToken = useAuthenticityToken()
	const [open, setOpen] = useState(
		!pathname.match(/^\/events\/(?<eventId>\w+)\/guests\/?$/),
	)
	const [currentTab] = useQueryState('tab', {
		defaultValue: tabs[0].value,
	})
	const searchParams = new URLSearchParams({
		redirectTo: `/events/${event.id}/guests`,
		tab: currentTab,
	})
	const [redirectTo] = useQueryState('redirectTo')
	const navigate = useNavigate()
	const processGuestIdScan = useCallback(
		function (guestId: string | null, speedCheckinEnabled: boolean) {
			const guestIdRegexp = /^c[0-9a-zA-Z]{24}$/ // ? Prisma cuid() regexp

			console.log(speedCheckinEnabled)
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

	const flows = [
		{
			id: 'add-from-crm',
			title: 'Add from CRM',
			to: ['/contacts', searchParams.toString()].join('?'),
			cta: 'Add now',
			icon: Contact01Icon,
		},
		{
			id: 'add-from-email',
			title: 'Add manually',
			to: ['./new', searchParams.toString()].join('?'),
			cta: 'Add your first guest',
			icon: CursorInWindowIcon,
		},
		{
			id: 'upload-csv',
			title: 'Upload a CSV file',
			to: `/import?eventId=${event.id}`,
			cta: 'Upload your CSV now',
			icon: File02Icon,
		},
	]

	const onValueChange = useCallback(
		(value: string) => {
			document.cookie = `${crmViewCookieKey}=${value}; path=/; max-age=${crmViewMaxAge}`
			const parsedValue = ViewSchema.safeParse(value)
			if (parsedValue.success) {
				setView(parsedValue.data)
			} else {
				setView(ViewSchema.Values.list)
			}
		},
		[crmViewCookieKey, crmViewMaxAge],
	)

	const aboutTabAvailableFields = useGuestListFieldInfos().filter(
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

	useEffect(() => {
		setOpen(!pathname.match(/^\/events\/(?<eventId>\w+)\/guests\/?$/))
	}, [open, pathname])

	return (
		<>
			<div className="flex flex-col h-full grow">
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
					<div className="max-w-lg grow">
						<SearchForm showClearButton />
					</div>

					{ownedEvent ? (
						<>
							<div className="flex items-center justify-between gap-3 grow">
								<GuestsBulkActions
									selectedGuestIds={selectedGuestIds}
									eventId={event.id}
								/>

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
							</div>
							<GuestQRScanner
								open={qrScannerOpen}
								close={() => setQrScannerOpen(false)}
								onScan={processGuestIdScan}
								fetcherKey={CHECK_IN_FETCHER_KEY}
							/>
						</>
					) : (
						<></>
					)}
				</div>
				<div className="flex items-center gap-x-2">
					<Button
						type="button"
						variant="default"
						onClick={() => null}
						className="w-fit"
						size="sm"
					>
						<GridIcon className="size-5" />
						Scan Badge
					</Button>
					<Button
						type="button"
						variant="default"
						onClick={() => null}
						className="w-fit"
						size="sm"
					>
						<PlusIcon className="size-5" />
						Quick Add
					</Button>
				</div>
				<div className="my-8 relative flex flex-col grow max-w-full">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 max-w-full mb-3">
						<nav className="flex gap-x-8 grow items-center relative overflow-x-auto">
							{tabs.map(tab => (
								<TabsLink
									key={tab.value}
									to={`?tab=${tab.value}`}
									prefetch="intent"
									active={tab.value === currentTab}
								>
									{tab.label}
									<CountAsync
										promise={
											tab.value === TabsSchema.Values.invited
												? invitedCount
												: tab.value === TabsSchema.Values.waitlist
													? waitlistCount
													: tab.value === TabsSchema.Values.going
														? goingCount
														: tab.value === TabsSchema.Values.notGoing
															? notGoingCount
															: tab.value === TabsSchema.Values.checkedIn
																? checkedInCount
																: tab.value === TabsSchema.Values.checkedOut
																	? checkedOutCount
																	: tab.value === TabsSchema.Values.rejected
																		? rejectedCount
																		: null
										}
									/>
								</TabsLink>
							))}
						</nav>
						<div
							className={cn('flex items-center justify-end gap-3 shrink-0', {
								hidden: isMobile,
							})}
						>
							<Tooltip>
								<TooltipTrigger>
									<Link
										to={`/api/events/${event.id}/guests/download.csv?tab=${currentTab}`}
										className={buttonVariants({
											variant: 'default',
											size: 'icon',
										})}
										reloadDocument
									>
										<Download04Icon />
									</Link>
								</TooltipTrigger>
								<TooltipContent>Download guests</TooltipContent>
							</Tooltip>

							<DropdownMenu>
								<Tooltip>
									<TooltipTrigger asChild>
										<DropdownMenuTrigger asChild>
											<Button
												type="button"
												variant="default"
												size="icon"
												className="shrink-0"
											>
												<ViewIcon className="size-4" />
											</Button>
										</DropdownMenuTrigger>
									</TooltipTrigger>
									<TooltipContent>Change field visibility</TooltipContent>
								</Tooltip>

								<DropdownMenuContent
									align="end"
									className="max-h-96 overflow-y-auto max-w-xs"
								>
									<DropdownMenuLabel>Toggle field visibility</DropdownMenuLabel>
									<p className="text-xs px-2">
										Control which fields appear when viewing a guest
									</p>
									<DropdownMenuSeparator />
									{aboutTabAvailableFields.map(field => (
										<DropdownMenuItem
											asChild
											key={`${field.name}-${field.custom ? 'custom' : 'base'}`}
											className="flex items-center gap-x-3 w-full gap-3"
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
								</DropdownMenuContent>
							</DropdownMenu>

							<ToggleGroup
								type="single"
								className="shrink-0 border rounded-lg"
								value={isMobile ? 'grid' : view}
								onValueChange={onValueChange}
							>
								<Tooltip>
									<TooltipTrigger asChild>
										<ToggleGroupItem
											value={ViewSchema.Values.grid}
											className={cn({
												'bg-secondary-100': view === ViewSchema.Values.grid,
											})}
										>
											<LayoutGridIcon />
										</ToggleGroupItem>
									</TooltipTrigger>
									<TooltipContent>Grid view</TooltipContent>
								</Tooltip>

								<Tooltip>
									<TooltipTrigger asChild>
										<ToggleGroupItem
											value={ViewSchema.Values.list}
											className={cn({
												'bg-secondary-100': view === ViewSchema.Values.list,
											})}
										>
											<ListViewIcon />
										</ToggleGroupItem>
									</TooltipTrigger>
									<TooltipContent>List view</TooltipContent>
								</Tooltip>
							</ToggleGroup>
						</div>
					</div>
					{guests.length > 0 ? (
						<>
							{!isMobile && view === ViewSchema.Values.list ? (
								<GuestsTable
									selectedGuestIds={selectedGuestIds}
									setSelectedGuestIds={setSelectedGuestIds}
								/>
							) : (
								<div className="!grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
									{guests.map(guest => (
										<GuestCard
											key={`guest-card-${guest.id}`}
											guest={guest}
											waitlistEnabled={!!event.waitlistEnabledAt}
										/>
									))}
								</div>
							)}
						</>
					) : currentTab === TabsSchema.Values.invited && !query ? (
						<div className="flex flex-col items-center justify-center gap-10 grow">
							<h2 className="text-center">
								Welcome {capitalCase(user.firstName)} 👋 <br /> Let's add people
								to your guest list
							</h2>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
								{flows.map(flow => (
									<Card key={flow.id}>
										<CardHeader className="items-center">
											<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
												<flow.icon
													className="size-10 text-primary"
													aria-hidden="true"
												/>
											</div>
										</CardHeader>
										<CardContent className="flex flex-col gap-10 items-center justify-center">
											<span>{flow.title}</span>
										</CardContent>
										<CardFooter>
											<Link
												to={flow.to}
												className={cn(buttonVariants(), 'w-full')}
											>
												{flow.cta}
											</Link>
										</CardFooter>
									</Card>
								))}
							</div>
						</div>
					) : currentTab === TabsSchema.Values.invited && query ? (
						<div>
							<h2 className="text-center text-muted-foreground mb-2">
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
						<div className="flex flex-col items-center justify-center gap-10 grow">
							<h2 className="text-center text-muted-foreground">
								No Guests Found
							</h2>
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
									<CardContent className="flex flex-col gap-10 items-center justify-center">
										<span>Add a guest</span>
									</CardContent>
									<CardFooter>
										<Link
											to={['./new', searchParams.toString()].join('?')}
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
			</div>
			<EventFloatingMenu
				eventId={event.id}
				eventType={event.type}
				guestCount={guests.length}
				cancelled={!!event.cancelledAt}
				waitlistEnabled={!!event.waitlistEnabledAt}
			/>
			<ResponsiveSheet
				open={open}
				onOpenChange={open => {
					if (!open) {
						navigate(
							`/events/${event.id}/guests${serialize({
								tab: currentTab,
								redirectTo,
								q: query,
							})}`,
							{
								preventScrollReset: true,
							},
						)
					}
				}}
			>
				<ResponsiveSheetContent
					className="height-95 md:!h-auto flex flex-col"
					forceMount
				>
					<Outlet />
				</ResponsiveSheetContent>
			</ResponsiveSheet>
		</>
	)
}
