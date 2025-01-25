import {
	File02Icon,
	UserAdd02Icon,
	UserGroupIcon,
	type HugeiconsProps,
} from '@hugeicons/react'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {
	Link,
	Outlet,
	useFetcher,
	useLoaderData,
	useLocation,
	useNavigate,
	useSearchParams,
} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {
	createSerializer,
	parseAsBoolean,
	parseAsInteger,
	parseAsString,
	useQueryState,
} from 'nuqs'
import {useEffect, useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Contacts as ContactsComponent} from '~/components/contacts'
import {EmptyState, type Action} from '~/components/contacts_table'
import {Form} from '~/components/forms'
import {H1} from '~/components/h1'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {Sheet, SheetContent} from '~/components/ui/sheet'
import {useIsMobile} from '~/hooks/use_mobile'
import {ContactSchema} from '~/routes/import'
import {requireUser} from '~/utils/auth.server.ts'
import {fetchContacts} from '~/utils/contacts.server'
import {
	CRM_COOKIE_KEY,
	crmStorage,
	getCrmExpirationDate,
} from '~/utils/cookies/crm.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server.ts'
import {cn, useIsPending} from '~/utils/misc'

export const PAGE_SIZE = 30
export const BASE = 10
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

export const SearchParamsSchema = z
	.object({
		edit: z
			.enum(['true', 'false'])
			.optional()
			.transform(val => val === 'true'),
		new: z
			.enum(['true', 'false'])
			.optional()
			.transform(val => val === 'true'),
		contactId: z.string().optional(),
		page: z
			.string()
			.optional()
			.transform(val => (val ? parseInt(val, BASE) : 1)),
	})
	.passthrough()

function useHiddenColumns() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof action>({key: TOGGLE_COLUMN_INTENT})
	if (fetcher.data?.intent === TOGGLE_COLUMN_INTENT) return fetcher.data.columns

	return data.hiddenColumns
}

function useVisibleColumns() {
	const data = useLoaderData<typeof loader>()
	const hiddenColumns = useHiddenColumns()
	const columns = [
		...Object.keys(ContactSchema.shape),
		...data.customFields.map(cf => cf.name),
	].filter(col => col !== 'photoUrl' && col !== 'rating')
	return columns.filter(
		col =>
			!hiddenColumns.includes(col) &&
			!data.customFields.some(cf => cf.name === col),
	)
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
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

export async function loader({request, params}: LoaderFunctionArgs) {
	console.log('Loader started with request:', request.url)
	console.log('Loader params:', params)

	try {
		// Step 1: Authenticate user
		const {client, user} = await requireUser(request)
		console.log('Authenticated user:', user?.id, 'Client ID:', client?.id)

		// Step 2: Parse search params
		const url = new URL(request.url)
		const searchParams = url.searchParams
		console.log('Search params received:', searchParams.toString())

		const parsedParams = SearchParamsSchema.parse(
			Object.fromEntries(searchParams),
		)
		const page = parsedParams.page
		console.log('Parsed search params:', parsedParams)

		// Step 3: Retrieve CRM session
		const crmSession = await crmStorage.getSession(
			request.headers.get('cookie'),
		)
		console.log('CRM session found:', crmSession ? 'Yes' : 'No')

		const hiddenColumns = crmSession.get(CRM_COOKIE_KEY)
			? JSON.parse(crmSession.get(CRM_COOKIE_KEY))
			: []
		console.log('Hidden columns:', hiddenColumns)

		// Step 4: Fetch custom fields
		const customFields = await prisma.customField.findMany({
			where: {
				clientId: client.id,
			},
			select: {
				id: true,
				name: true,
				label: true,
				datatype: true,
			},
			orderBy: {createdAt: 'asc'},
		})
		console.log('Custom fields fetched:', customFields.length)

		// Step 5: Define columns
		const columns = [
			...Object.keys(ContactSchema.shape),
			...customFields.map(cf => cf.name),
		].filter(col => col !== 'photoUrl' && col !== 'rating')
		console.log('Generated columns:', columns)

		// Step 6: Filter visible fields
		const visibleCustomFields = customFields.filter(
			cf => !hiddenColumns.includes(cf.name),
		)
		const visibleColumns = columns.filter(
			col =>
				!hiddenColumns.includes(col) &&
				!customFields.some(cf => cf.name === col),
		)

		console.log('Visible custom fields:', visibleCustomFields.length)
		console.log('Visible columns:', visibleColumns)

		// Step 7: Fetch contacts data
		const {contacts, totalPages, searchQuery} = await fetchContacts({
			request,
			params,
			clientId: client.id,
			visibleCustomFields,
		})
		console.log('Contacts fetched:', contacts, 'Total pages:', totalPages)

		// Step 8: Return final response
		return {
			user,
			contacts,
			pagination: {
				currentPage: page,
				totalPages,
			},
			visibleCustomFields,
			customFields,
			columns,
			visibleColumns,
			hiddenColumns,
			searchQuery,
		}
	} catch (error) {
		console.error('Loader error:', error)
		throw error
	}
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const body = await request.json()
	const parsedBody = ContactsActionSchema.safeParse(body)
	if (!parsedBody.success) {
		throw data({status: 'error', error: parsedBody.error} as const, {
			headers: await createToastHeaders({
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			}),
		})
	}

	const columns = parsedBody.data.columns
	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	crmSession.set(CRM_COOKIE_KEY, JSON.stringify(columns))

	return data({intent: TOGGLE_COLUMN_INTENT, columns} as const, {
		headers: {
			'set-cookie': await crmStorage.commitSession(crmSession, {
				expires: getCrmExpirationDate(),
			}),
		},
	})
}

export default function Contacts() {
	const {
		contacts,
		visibleCustomFields,
		pagination,
		columns,
		user,
		searchQuery,
	} = useLoaderData<typeof loader>()

	contacts.catch(error => ({contactsPromiseError: error}))
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const [searchParams] = useSearchParams()
	const [page] = useQueryState('page', parseAsInteger)
	const navigate = useNavigate()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()
	const [open, setOpen] = useState(!pathname.match(/^\/contacts\/?$/))
	const redirectTo = searchParams.get('redirectTo')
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

	useEffect(() => {
		setOpen(!pathname.match(/^\/contacts\/?$/))
	}, [open, pathname])

	return (
		<div className="flex flex-col grow">
			<H1>Contacts</H1>
			<ContactsComponent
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
										<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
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
													className="w-full relative"
													disabled={isPending}
												>
													{flow.cta}
													<Spinner
														active={isLoading}
														className="absolute right-3"
													/>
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

			<Sheet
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
				<SheetContent side={isMobile ? 'bottom' : 'right'} forceMount>
					<Outlet />
				</SheetContent>
			</Sheet>
		</div>
	)
}
