import {invariantResponse} from '@epic-web/invariant'
import {CustomFieldType} from '@prisma/client'
import {type LoaderFunctionArgs, json} from '@remix-run/node'
import {Link, useFetcher, useLoaderData} from '@remix-run/react'
import {ContactsTable, EmptyState} from '~/components/contacts_table'
import {UserRemoveIcon} from '~/components/icons/user_remove_icon'
import {buttonVariants} from '~/components/ui/button'
import {
	BASE,
	SELECT_CONTACTS_INTENT,
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/routes/contacts'
import {ContactSchema} from '~/routes/contacts_+/import'
import {requireUser} from '~/utils/auth.server'
import {fetchContacts} from '~/utils/contacts.server'
import {contactsStorage, crmCookieKey, crmStorage} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server'

function useHiddenColumns() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof contactsAction>({key: TOGGLE_COLUMN_INTENT})
	if (fetcher.data?.intent === TOGGLE_COLUMN_INTENT) return fetcher.data.columns

	return data.hiddenColumns
}

function useSelectedContactIds() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof contactsAction>({
		key: SELECT_CONTACTS_INTENT,
	})
	if (fetcher.data?.intent === SELECT_CONTACTS_INTENT)
		return fetcher.data.contactIds

	return data.selectedContactIds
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

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const id = params.id
	invariantResponse(id, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			guests: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const page = searchParams.get('page') || '1'
	const pageNumber = parseInt(page, BASE)
	const redirectTo = new URLSearchParams({redirectTo: `/events/${id}/guests`})
	const importContactLink = ['/contacts/import', redirectTo].join('?')
	const newContactLink = ['/contacts/new', redirectTo].join('?')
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
	const {contacts, totalPages, selectedContactIds, contactsSession} =
		await fetchContacts(request, visibleCustomFields)

	return json(
		{
			event,
			importContactLink,
			newContactLink,
			contacts,
			pagination: {currentPage: pageNumber, totalPages},
			visibleCustomFields,
			customFields,
			columns,
			visibleColumns,
			hiddenColumns,
			selectedContactIds,
		},
		{
			headers: {
				'set-cookie': await contactsStorage.commitSession(contactsSession),
			},
		},
	)
}

export default function Guests() {
	const {
		event,
		importContactLink,
		newContactLink,
		contacts,
		visibleCustomFields,
		pagination,
		columns,
	} = useLoaderData<typeof loader>()
	const guests = event.guests
	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const selectedContactIds = useSelectedContactIds()

	return (
		<div className="flex flex-col h-full">
			<h1 className="mb-10">
				{guests.length > 0 ? 'Your Guests' : 'Pick your guest list'}
			</h1>
			{guests.length === 0 ? (
				<ContactsTable
					contacts={contacts}
					columns={columns}
					visibleColumns={visibleColumns}
					hiddenColumns={hiddenColumns}
					visibleCustomFields={visibleCustomFields}
					pagination={pagination}
					ids={selectedContactIds}
				>
					<EmptyState>
						<div className="flex flex-col items-center justify-center gap-3 h-full">
							<UserRemoveIcon className="size-24" />
							<h3>You have no contacts</h3>
							<span className="text-center">
								But you're in the right place! Start by building your CRM
							</span>
							<Link
								to={importContactLink}
								className={buttonVariants({variant: 'primary', size: 'xl'})}
							>
								Let's do it
							</Link>
							<div className="flex flex-col gap-1">
								<span className="text-center">
									Or add a single contact{' '}
									<Link
										to={newContactLink}
										className="text-primary hover:text-primary-700"
									>
										here
									</Link>
								</span>
							</div>
						</div>
					</EmptyState>
				</ContactsTable>
			) : null}
		</div>
	)
}
