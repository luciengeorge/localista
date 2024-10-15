import {UserRemove02Icon} from '@hugeicons/react'
import {CustomFieldType} from '@prisma/client'
import {
	unstable_data as data,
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
import {z} from 'zod'
import {
	ContactsTable,
	EmptyState,
	type Action,
} from '~/components/contacts_table'
import {H1} from '~/components/h1'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server.ts'
import {fetchContacts} from '~/utils/contacts.server'
import {
	contactsCookieKey,
	contactsStorage,
	crmCookieKey,
	crmStorage,
	getCrmExpirationDate,
} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server.ts'
import {createToastHeaders} from '~/utils/toast.server'
import {ContactSchema} from './contacts_+/import'

export const PAGE_SIZE = 30
export const BASE = 10
export const TOGGLE_COLUMN_INTENT = 'toggle-columns'
export const SELECT_CONTACTS_INTENT = 'select-contacts'

export const ContactsActionSchema = z
	.object({
		intent: z.literal(TOGGLE_COLUMN_INTENT),
		columns: z.array(z.string()),
	})
	.or(
		z.object({
			intent: z.literal(SELECT_CONTACTS_INTENT),
			contactIds: z.array(z.string()),
		}),
	)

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

function useSelectedContactIds() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof action>({key: SELECT_CONTACTS_INTENT})
	if (fetcher.data?.intent === SELECT_CONTACTS_INTENT)
		return fetcher.data.contactIds

	return data.selectedContactIds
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

	const {contacts, totalPages, selectedContactIds} = await fetchContacts(
		request,
		params,
		visibleCustomFields,
	)

	return {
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
		selectedContactIds,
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

	switch (parsedBody.data.intent) {
		case TOGGLE_COLUMN_INTENT:
			const columns = parsedBody.data.columns
			const crmSession = await crmStorage.getSession(
				request.headers.get('cookie'),
			)
			crmSession.set(crmCookieKey, JSON.stringify(columns))

			return data({intent: TOGGLE_COLUMN_INTENT, columns} as const, {
				headers: {
					'set-cookie': await crmStorage.commitSession(crmSession, {
						expires: getCrmExpirationDate(),
					}),
				},
			})
		case SELECT_CONTACTS_INTENT:
			const contactIds = parsedBody.data.contactIds
			const contactsSession = await contactsStorage.getSession(
				request.headers.get('cookie'),
			)
			contactsSession.set(contactsCookieKey, JSON.stringify(contactIds))
			return data({intent: SELECT_CONTACTS_INTENT, contactIds} as const, {
				headers: {
					'set-cookie': await contactsStorage.commitSession(contactsSession, {
						expires: getCrmExpirationDate(),
					}),
				},
			})
		default:
			throw data({status: 'error', error: null} as const, {
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Action not supported',
				}),
			})
	}
}

export default function Contacts() {
	const {contacts, visibleCustomFields, pagination, columns} =
		useLoaderData<typeof loader>()
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const selectedContactIds = useSelectedContactIds()

	const [searchParams] = useSearchParams()
	const eventIdParam = searchParams.get('eventId')
	const groupIdParam = searchParams.get('groupId')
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
			<H1 className="mb-10">
				{eventIdParam
					? 'Pick your guest list'
					: groupIdParam
						? 'Add contacts to your group'
						: 'Contacts'}
			</H1>
			<ContactsTable
				contacts={contacts}
				hiddenColumns={hiddenColumns}
				visibleColumns={visibleColumns}
				columns={columns}
				pagination={pagination}
				visibleCustomFields={visibleCustomFields}
				ids={selectedContactIds}
				actions={actions}
			>
				<EmptyState>
					<div className="flex flex-col items-center justify-center gap-3">
						<UserRemove02Icon className="size-24" />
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
							Let's do it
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
