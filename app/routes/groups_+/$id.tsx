import {invariantResponse} from '@epic-web/invariant'
import {
	Delete02Icon,
	PencilEdit01Icon,
	UserRemove02Icon,
} from '@hugeicons/react'
import {
	CustomFieldType,
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type GroupMember,
} from '@prisma/client'
import {
	data,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, Outlet, useFetcher, useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import {ConfirmDeleteDialog} from '~/components/confirm_delete_dialog'
import {ContactsTable, EmptyState} from '~/components/contacts_table'
import {H1} from '~/components/h1'
import {buttonVariants} from '~/components/ui/button'
import {
	BASE,
	SELECT_CONTACTS_INTENT,
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/routes/contacts'
import {requireUser} from '~/utils/auth.server'
import {fetchContacts} from '~/utils/contacts.server'
import {
	contactsStorage,
	crmCookieKey,
	crmStorage,
} from '~/utils/cookies/crm.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn} from '~/utils/misc'
import {ContactSchema} from '../contacts_+/import'

export type Member = Pick<GroupMember, 'id'> & {
	contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'> & {
		image:
			| (Pick<ContactImage, 'id'> & {
					variants: Array<Pick<ContactImageVariant, 'url'>>
			  })
			| null
	}
}

function useHiddenColumns() {
	const data = useLoaderData<typeof loader>()
	const fetcher = useFetcher<typeof contactsAction>({key: TOGGLE_COLUMN_INTENT})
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
	const fetcher = useFetcher<typeof contactsAction>({
		key: SELECT_CONTACTS_INTENT,
	})
	if (fetcher.data?.intent === SELECT_CONTACTS_INTENT)
		return fetcher.data.contactIds

	return data.selectedContactIds
}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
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
			title: 'Group | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Group | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/groups/${data?.group.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	const group = await prisma.group.findUnique({
		where: {id, clientId: client.id},
		select: {
			id: true,
			name: true,
		},
	})
	invariantResponse(group, 'Not Found', {status: 404})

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

	const {contacts, totalPages, selectedContactIds, contactsSession} =
		await fetchContacts(request, params, visibleCustomFields)

	if (contacts.length === 0) {
		const redirectTo = new URLSearchParams({
			redirectTo: `/groups/${id}`,
			groupId: id,
		})
		const contactsLink = ['/contacts', redirectTo].join('?')
		throw redirect(contactsLink)
	}

	return data(
		{
			group,
			contacts,
			pagination: {
				currentPage: pageNumber,
				totalPages,
			},
			visibleCustomFields,
			columns,
			visibleColumns,
			hiddenColumns,
			customFields,
			selectedContactIds,
		},
		{
			headers: {
				'set-cookie': await contactsStorage.commitSession(contactsSession),
			},
		},
	)
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	await validatePostRequest(request)

	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	await prisma.group.delete({
		where: {id, clientId: client.id},
		select: {
			id: true,
		},
	})

	return await redirectWithToast('/groups', {
		status: 'success',
		description: 'Group deleted successfully.',
	})
}

export default function Group() {
	const {group, contacts, columns, pagination, visibleCustomFields} =
		useLoaderData<typeof loader>()

	const hiddenColumns = useHiddenColumns()
	const visibleColumns = useVisibleColumns()
	const selectedContactIds = useSelectedContactIds()
	const [open, setOpen] = useState(false)

	return (
		<>
			<div className="flex flex-col h-[calc(100dvh-172px)]">
				<div className="flex items-center justify-between mb-10">
					<H1>{group.name}</H1>
					<div className="flex items-center justify-end">
						<Link
							to="./edit"
							className={cn(
								buttonVariants({variant: 'link'}),
								'group flex flex-col items-center justify-center h-auto',
							)}
						>
							<PencilEdit01Icon className="size-6" />
						</Link>
						<button
							type="button"
							onClick={() => setOpen(true)}
							className="p-0 flex items-center justify-center text-destructive group focus:outline-none text-xs"
						>
							<span className="sr-only">delete group</span>
							<Delete02Icon className="size-6" />
						</button>
						<ConfirmDeleteDialog
							id={group.id}
							open={open}
							setOpen={setOpen}
							resource="group"
						/>
					</div>
				</div>
				<ContactsTable
					contacts={contacts}
					visibleColumns={visibleColumns}
					hiddenColumns={hiddenColumns}
					visibleCustomFields={visibleCustomFields}
					columns={columns}
					pagination={pagination}
					ids={selectedContactIds}
				>
					<EmptyState>
						<div className="flex flex-col items-center justify-center gap-3">
							<UserRemove02Icon className="size-24" />
							<h3>You have no contacts</h3>
							<span className="text-center">
								But you're in the right place! Start by building your CRM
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
			</div>
			<Outlet />
		</>
	)
}
