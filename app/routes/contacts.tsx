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
	const searchQuery = searchParams.get('q') || undefined
	const page = searchParams.get('page') || '1'
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const parsedSortBy = Object.keys(ContactSchema).includes(sortBy)
		? sortBy
		: 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const parsedDirection = ['asc', 'desc'].includes(direction)
		? direction
		: 'asc'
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

	const filter = searchQuery
		? {
				OR: [
					{firstName: {search: searchQuery}},
					{lastName: {search: searchQuery}},
					{email: {search: searchQuery}},
					{instagramHandle: {search: searchQuery}},
					{description: {search: searchQuery}},
					{
						contactCustomFields: {
							some: {
								data: {
									path: ['value'],
									string_contains: searchQuery,
								},
							},
						},
					},
				],
			}
		: {}

	const totalContactCount = await prisma.contact.count({
		where: {
			clientId: client.id,
			...filter,
		},
		cacheStrategy: {
			ttl: 60,
			swr: 60,
		},
	})
	const totalPages = Math.ceil(totalContactCount / PAGE_SIZE)
	const contacts = await prisma.contact.findMany({
		take: PAGE_SIZE,
		skip: (pageNumber - 1) * PAGE_SIZE,
		where: {clientId: client.id, ...filter},
		omit: {createdAt: true, updatedAt: true},
		include: {
			client: {
				select: {
					customFields: {
						where: {id: {in: visibleCustomFields.map(cf => cf.id)}},
						select: {
							id: true,
							name: true,
							label: true,
							datatype: true,
							defaultData: true,
							contactCustomFields: {
								select: {
									id: true,
									customFieldId: true,
									data: true,
									contactId: true,
								},
							},
						},
						orderBy: {createdAt: 'asc'},
					},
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
			contactTags: {
				select: {
					id: true,
					tag: {
						select: {
							name: true,
						},
					},
				},
			},
		},
		orderBy: {[parsedSortBy]: parsedDirection},
		cacheStrategy: {
			ttl: 60,
			swr: 60,
		},
	})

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
			<h2 className="heading">Contacts</h2>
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
