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
	useSearchParams,
} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {
	ContactsTable,
	EmptyState,
	type Action,
} from '~/components/contacts_table'
import {Form} from '~/components/forms'
import {H1} from '~/components/h1'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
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
import {ContactSchema} from './import'

export const PAGE_SIZE = 30
export const BASE = 10
export const TOGGLE_COLUMN_INTENT = 'toggle-columns'

type Flow = {
	id: string
	title: string
	icon: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	to: string
	cta: string
}

const actions = [
	{
		type: 'link',
		to: '/groups/new',
		text: 'Create Group',
		id: 'create-group',
	},
] as Array<Action>

export const ContactsActionSchema = z.object({
	intent: z.literal(TOGGLE_COLUMN_INTENT),
	columns: z.array(z.string()),
})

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
	].filter(col => col !== 'photoUrl')
	return columns.filter(
		col =>
			!hiddenColumns.includes(col) &&
			!data.customFields.some(cf => cf.name === col),
	)
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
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
			content: 'https://app.localista.ai/contacts',
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const page = searchParams.get('page') || '1'
	const pageNumber = parseInt(page, BASE)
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
		},
		orderBy: {createdAt: 'asc'},
	})
	const columns = [
		...Object.keys(ContactSchema.shape),
		...customFields.map(cf => cf.name),
	].filter(col => col !== 'photoUrl')
	const visibleCustomFields = customFields.filter(
		cf => !hiddenColumns.includes(cf.name),
	)
	const visibleColumns = columns.filter(
		col =>
			!hiddenColumns.includes(col) && !customFields.some(cf => cf.name === col),
	)

	const {contacts, totalPages, searchQuery} = await fetchContacts(
		request,
		params,
		visibleCustomFields,
	)

	return {
		user,
		contacts,
		pagination: {
			currentPage: pageNumber,
			totalPages,
		},
		visibleCustomFields,
		customFields,
		columns,
		visibleColumns,
		hiddenColumns,
		searchQuery,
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
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const [searchParams] = useSearchParams()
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
					to: ['/api/contacts/sample', redirectToSearchParams?.toString]
						.filter(Boolean)
						.join('?'),
					cta: 'Start',
				},
		{
			id: 'add-contact',
			title: 'Add a contact manually',
			icon: UserAdd02Icon,
			to: ['/contacts/new', redirectToSearchParams?.toString]
				.filter(Boolean)
				.join('?'),
			cta: 'Add contact',
		},
		{
			id: 'import-contacts',
			title: 'Import contacts from a CSV file',
			icon: File02Icon,
			to: ['/contacts/import', redirectToSearchParams?.toString]
				.filter(Boolean)
				.join('?'),
			cta: 'Import',
		},
	].filter(Boolean) as Flow[]
	console.log('_contacts')

	return (
		<div className="flex flex-col grow">
			<H1>Contacts</H1>
			<ContactsTable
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
			</ContactsTable>
			<Outlet />
		</div>
	)
}
