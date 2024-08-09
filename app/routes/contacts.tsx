import {CustomFieldType} from '@prisma/client'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {
	Link,
	Outlet,
	useFetcher,
	useLoaderData,
	useSearchParams,
} from '@remix-run/react'
import {
	ContactsTable,
	EmptyState,
	type Action,
} from '~/components/contacts_table'
import {UserRemoveIcon} from '~/components/icons/user_remove_icon'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server.ts'
import {fetchContacts} from '~/utils/contacts.server'
import {
	crmCookieKey,
	crmStorage,
	getCrmExpirationDate,
} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server.ts'
import {ContactSchema} from './contacts_+/import'

export const PAGE_SIZE = 30
export const BASE = 10
export const FETCHER_KEY = 'toggle-columns'

function useHiddenColumns() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof action>({key: FETCHER_KEY})
	if (fetcher.data?.columns) return fetcher.data.columns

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

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const url = new URL(request.url)
	const searchParams = url.searchParams
	const page = searchParams.get('page') || '1'
	const pageNumber = parseInt(page, BASE)
	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	const hiddenColumns = (
		crmSession.get(crmCookieKey) ? JSON.parse(crmSession.get(crmCookieKey)) : []
	) as Array<string>

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
			type: CustomFieldType.CONTACT,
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

	const {contacts, totalPages} = await fetchContacts(
		request,
		visibleCustomFields,
	)

	return json({
		client,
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
	})
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const columns = (await request.json()) as string[]

	const crmSession = await crmStorage.getSession(request.headers.get('cookie'))
	crmSession.set(crmCookieKey, JSON.stringify(columns))

	return json(
		{columns},
		{
			headers: {
				'set-cookie': await crmStorage.commitSession(crmSession, {
					expires: getCrmExpirationDate(),
				}),
			},
		},
	)
}

export default function Contacts() {
	const {contacts, visibleCustomFields, pagination, columns} =
		useLoaderData<typeof loader>()
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()

	const [searchParams] = useSearchParams()
	const searchQuery = searchParams.get('q')
	const actions = [
		{
			type: 'link',
			to: '/contacts/new',
			text: 'Add contact',
			id: 'add-contact',
		},
		{
			type: 'link',
			to: '/contacts/import',
			text: 'Import contacts',
			id: 'import-contacts',
		},
		{
			type: 'link',
			to: '/groups/new',
			text: 'New Group',
			id: 'new-group',
		},
	] as Array<Action>

	return (
		<div className="flex flex-col h-[calc(100dvh-172px)]">
			<h1 className="mb-10">Contacts</h1>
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
					<div className="flex flex-col items-center justify-center gap-3">
						<UserRemoveIcon className="size-24" />
						<h3>{searchQuery ? 'No results found' : 'You have no contacts'}</h3>
						<span className="text-center">
							{searchQuery
								? 'Add more contacts now'
								: "But you're in the right place! Start by building your CRM"}
						</span>
						<Link
							to="/contacts/import"
							className={buttonVariants({variant: 'primary', size: 'xl'})}
						>
							Let's do it!
						</Link>
						<div className="flex flex-col gap-1">
							<span className="text-center">
								Or add a single contact{' '}
								<Link
									to="/contacts/new"
									className="text-primary hover:text-primary-700"
								>
									here
								</Link>
							</span>
						</div>
					</div>
				</EmptyState>
			</ContactsTable>
			<Outlet />
		</div>
	)
}
