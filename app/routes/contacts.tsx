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
import {ContactsTable, EmptyState} from '~/components/contacts_table'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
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
			>
				<EmptyState>
					<h3>
						{searchQuery
							? 'No results found'
							: "You don't have any contacts yet"}
					</h3>
					<div>
						<Link
							to="./new"
							className="group flex flex-col items-center justify-center gap-4"
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">
								{searchQuery
									? 'Add more contacts now'
									: 'Add your first contact now'}
							</span>
						</Link>
					</div>
				</EmptyState>
			</ContactsTable>
			<Outlet />
		</div>
	)
}
