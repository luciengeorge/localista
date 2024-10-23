import {File02Icon, UserAdd02Icon, UserGroupIcon} from '@hugeicons/react'
import {CustomFieldType} from '@prisma/client'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, Outlet, useFetcher, useLoaderData} from '@remix-run/react'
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
	contactsCookieKey,
	contactsStorage,
	crmCookieKey,
	crmStorage,
	getCrmExpirationDate,
} from '~/utils/cookies/crm.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server.ts'
import {cn, useIsPending} from '~/utils/misc'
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
	const {client, user} = await requireUser(request)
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
	const {contacts, visibleCustomFields, pagination, columns, user} =
		useLoaderData<typeof loader>()
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const selectedContactIds = useSelectedContactIds()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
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
	const createFlows = [
		{
			id: 'sample-contacts',
			title: 'Start with 10 sample contacts',
			icon: UserGroupIcon,
			to: '/api/contacts/sample',
			cta: 'Start',
		},
		{
			id: 'add-contact',
			title: 'Add a contact manually',
			icon: UserAdd02Icon,
			to: '/contacts/new',
			cta: 'Add contact',
		},
		{
			id: 'import-contacts',
			title: 'Import contacts from a CSV file',
			icon: File02Icon,
			to: '/contacts/import',
			cta: 'Import',
		},
	]

	return (
		<div className="flex flex-col h-[calc(100dvh-172px)]">
			<H1 className="mb-10">Contacts</H1>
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
					<div className="flex flex-col items-center justify-center gap-10">
						<h2>
							Welcome {capitalCase(user.firstName)} 👋 Let's add your first
							contacts
						</h2>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
							{createFlows.map(flow => (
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
												<Button
													className="w-full gap-3 relative"
													disabled={isPending}
												>
													{flow.cta}{' '}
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
