import {Contacts as ContactsComponent} from '@/components/contacts/contacts'
import {EmptyState, type Action} from '@/components/contacts/contacts-table'
import {EventDropdownMenuItem} from '@/components/events/add-to-event-button'
import {Form} from '@/components/forms'
import PlusSignIcon from '@/components/icons/plus-sign-icon'
import {Button, buttonVariants} from '@/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '@/components/ui/card'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
} from '@/components/ui/responsive-sheet'
import {useIsPending} from '@/hooks/use-is-pending'
import {type loader as eventsLoader} from '@/routes/api+/events+/index'
import {EVENT_PATH_REGEX} from '@/routes/events+/$id+/route'
import {requireUser} from '@/utils/auth/auth.server'
import {fetchContacts} from '@/utils/contacts/contacts.server'
import {
	ColumnVisibilityFormSchema,
	ContactSchema,
} from '@/utils/contacts/schemas'
import {
	CRM_COOKIE_KEY,
	crmStorage,
	getCrmExpirationDate,
} from '@/utils/cookies/crm.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {cn} from '@/utils/misc/misc'
import {parseWithZod} from '@conform-to/zod'
import {
	ArrowDown01Icon,
	File02Icon,
	UserAdd02Icon,
	UserGroupIcon,
	type HugeiconsProps,
} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {
	createSerializer,
	parseAsBoolean,
	parseAsInteger,
	parseAsString,
	useQueryState,
} from 'nuqs'
import {useEffect, useState} from 'react'
import {
	Link,
	Outlet,
	data,
	useFetcher,
	useLocation,
	useNavigate,
} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '~/app/components/ui/dropdown-menu'
import {type Route} from './+types/route'

export const TOGGLE_COLUMN_INTENT = 'toggle-columns'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

type Flow = {
	id: string
	title: string
	icon: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	to: string
	cta: string
}

export const handle = {
	breadcrumb: 'contacts',
}

const actions = [
	{
		type: 'link',
		to: '/groups/new',
		text: 'Create Group',
		id: 'create-group',
	},
] as Array<Action>

export const serialize = createSerializer({
	page: parseAsInteger.withDefault(1),
	q: parseAsString,
	redirectTo: parseAsString,
	scan: parseAsBoolean,
})

export const ContactsActionSchema = z.object({
	intent: z.literal(TOGGLE_COLUMN_INTENT),
	columns: z.array(z.string()),
})

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export const meta: Route.MetaFunction = ({matches}) => {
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
			title: 'Contacts | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Contacts | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/contacts`,
		},
	]
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {client, user} = await requireUser(request)

	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	const hiddenColumns = (
		crmSession.get(CRM_COOKIE_KEY)
			? JSON.parse(crmSession.get(CRM_COOKIE_KEY))
			: []
	) as Array<string>

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			name: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
		orderBy: {createdAt: 'asc'},
	})
	const contactColumns = [...ContactSchema.keyof().options]
	const customFieldsColumns = customFields.map(cf => cf.name)
	const columns = [...contactColumns, ...customFieldsColumns].filter(
		col => !(col === 'photoUrl'),
	)
	const visibleCustomFields = customFields.filter(
		cf => !hiddenColumns.includes(cf.name),
	)
	const visibleColumns = contactColumns.filter(
		col => !hiddenColumns.includes(col),
	)

	const {contacts, nextCursor, previousCursor, searchQuery} =
		await fetchContacts({
			request,
			params,
			clientId: client.id,
		})

	return {
		user,
		contacts,
		pagination: {
			nextCursor,
			previousCursor,
		},
		visibleCustomFields,
		customFields,
		columns,
		visibleColumns,
		hiddenColumns,
		searchQuery,
	}
}

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {
		schema: ColumnVisibilityFormSchema,
	})
	if (submission.status !== 'success') {
		throw data({status: 'error', result: submission.reply()} as const, {
			headers: await createToastHeaders({
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			}),
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {column} = submission.value
	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	const hiddenColumns: string[] = crmSession.get(CRM_COOKIE_KEY)
		? JSON.parse(crmSession.get(CRM_COOKIE_KEY))
		: []
	if (hiddenColumns.includes(column)) {
		hiddenColumns.splice(hiddenColumns.indexOf(column), 1)
	} else {
		hiddenColumns.push(column)
	}
	crmSession.set(CRM_COOKIE_KEY, JSON.stringify(hiddenColumns))

	return data({status: 'success', result: hiddenColumns} as const, {
		headers: {
			'set-cookie': await crmStorage.commitSession(crmSession, {
				expires: getCrmExpirationDate(),
			}),
		},
	})
}

export default function Contacts({loaderData}: Route.ComponentProps) {
	const {
		contacts,
		visibleCustomFields,
		pagination,
		columns,
		user,
		searchQuery,
		hiddenColumns,
		visibleColumns,
	} = loaderData
	const eventsFetcher = useFetcher<typeof eventsLoader>()
	const [page] = useQueryState('page', parseAsInteger)
	const navigate = useNavigate()
	const {pathname} = useLocation()
	const [open, setOpen] = useState(!pathname.match(/^\/contacts\/?$/))
	const [redirectTo] = useQueryState('redirectTo', parseAsString)
	const eventId = redirectTo?.match(EVENT_PATH_REGEX)?.groups?.eventId

	const redirectToSearchParams = redirectTo
		? new URLSearchParams({
				redirectTo,
			})
		: null
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const flows = [
		searchQuery
			? null
			: {
					id: 'sample-contacts',
					title: 'Start with 10 sample contacts',
					icon: UserGroupIcon,
					to: ['/api/contacts/sample', redirectToSearchParams?.toString()]
						.filter(Boolean)
						.join('?'),
					cta: 'Start',
				},
		{
			id: 'add-contact',
			title: 'Add a contact manually',
			icon: UserAdd02Icon,
			to: `/contacts/new${serialize({redirectTo, q: searchQuery})} `,
			cta: 'Add contact',
		},
		{
			id: 'import-contacts',
			title: 'Import contacts from a CSV file',
			icon: File02Icon,
			to: ['/import', redirectToSearchParams?.toString()]
				.filter(Boolean)
				.join('?'),
			cta: 'Import',
		},
	].filter(Boolean) as Flow[]

	const [selectedContactIds, setSelectedContactIds] = useState<string[]>([])

	useEffect(() => {
		if (eventsFetcher.state === 'idle' && !eventsFetcher.data) {
			const path = eventId ? `/api/events?eventId=${eventId}` : '/api/events'
			eventsFetcher.load(path)
		}
	}, [eventsFetcher, eventId])

	useEffect(() => {
		setOpen(!pathname.match(/^\/contacts\/?$/))
	}, [open, pathname])

	return (
		<div className="flex w-full grow flex-col">
			<div className="mb-4 flex w-full items-start justify-between">
				<div>
					<h1 className="font-unbounded">Contacts</h1>
					<h2 className="font-heading text-sm normal-case">
						Access your full contact list — add, edit, or invite with ease.
					</h2>
				</div>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							type="button"
							variant="primary"
							className="translate-y-1 !rounded-xl"
						>
							Add to event <ArrowDown01Icon className="size-4" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						{!eventsFetcher.data ? (
							<span className="px-3 italic text-gray-500">
								Loading events...
							</span>
						) : (
							<>
								{eventsFetcher.data.events.map(event => (
									<EventDropdownMenuItem
										key={event.id}
										event={event}
										events={eventsFetcher.data!.events}
										selectedContactIds={selectedContactIds}
									/>
								))}
								{eventsFetcher.data.events.length > 0 ? (
									<DropdownMenuSeparator />
								) : null}
								<DropdownMenuItem className="cursor-pointer" asChild>
									<Link to="/events/new" className="flex items-center gap-3">
										<PlusSignIcon className="size-4" /> Create new event
									</Link>
								</DropdownMenuItem>
							</>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<ContactsComponent
				selectedContactIds={selectedContactIds}
				setSelectedContactIds={setSelectedContactIds}
				contacts={contacts}
				hiddenColumns={hiddenColumns}
				visibleColumns={visibleColumns}
				columns={columns}
				pagination={pagination}
				visibleCustomFields={visibleCustomFields}
				actions={actions}
			>
				<EmptyState>
					<div className="flex flex-col items-center justify-center gap-10">
						<h2 className="text-center">
							{searchQuery ? (
								<>
									No contacts found <br />
									Add more contacts
								</>
							) : (
								<>
									Welcome {capitalCase(user.firstName)} 👋 <br />
									Let's add your first contacts
								</>
							)}
						</h2>
						<div
							className={cn(
								'grid grid-cols-1 gap-6',
								searchQuery ? 'md:grid-cols-2' : 'md:grid-cols-3',
							)}
						>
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
									<CardContent className="flex flex-col items-center justify-center gap-10">
										<span>{flow.title}</span>
									</CardContent>
									<CardFooter>
										{flow.id === 'sample-contacts' ? (
											<Form action={flow.to} method="POST" className="w-full">
												{redirectTo ? (
													<input
														type="hidden"
														name="redirectTo"
														value={redirectTo}
													/>
												) : null}
												<Button
													className="relative w-full"
													disabled={isPending}
													loading={isLoading}
												>
													{flow.cta}
												</Button>
											</Form>
										) : (
											<Link
												to={flow.to}
												className={cn(buttonVariants(), 'w-full')}
											>
												{flow.cta}
											</Link>
										)}
									</CardFooter>
								</Card>
							))}
						</div>
					</div>
				</EmptyState>
			</ContactsComponent>

			<ResponsiveSheet
				open={open}
				onOpenChange={open => {
					if (!open) {
						navigate(
							`/contacts${serialize({page, q: searchQuery, redirectTo})}`,
							{
								preventScrollReset: true,
							},
						)
					}
				}}
			>
				<ResponsiveSheetContent
					className="height-95 flex flex-col md:!h-auto"
					forceMount
				>
					<Outlet />
				</ResponsiveSheetContent>
			</ResponsiveSheet>
		</div>
	)
}
