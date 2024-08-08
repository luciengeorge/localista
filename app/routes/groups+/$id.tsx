import {invariantResponse} from '@epic-web/invariant'
import {
	CustomFieldType,
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type GroupMember,
} from '@prisma/client'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {ContactsTable, EmptyState} from '~/components/contacts_table'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {EditIcon} from '~/components/icons/edit_icon'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {fetchContacts} from '~/utils/contacts.server'
import {crmCookieKey, crmStorage} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'
import {BASE} from '../contacts'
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

	const {contacts, totalPages} = await fetchContacts(
		request,
		visibleCustomFields,
	)

	return json({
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
	})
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
	const {
		group,
		contacts,
		hiddenColumns,
		visibleColumns,
		columns,
		pagination,
		visibleCustomFields,
	} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col h-[calc(100dvh-172px)]">
			<div className="flex items-center justify-between mb-3">
				<h2 className="heading">{group.name}</h2>
				<Link
					to="./edit"
					className={cn(
						buttonVariants({variant: 'link'}),
						'group flex flex-col items-center justify-center gap-4 h-auto',
					)}
				>
					<EditIcon className="mx-auto size-6" />
				</Link>
			</div>
			<ContactsTable
				contacts={contacts}
				visibleColumns={visibleColumns}
				hiddenColumns={hiddenColumns}
				visibleCustomFields={visibleCustomFields}
				columns={columns}
				pagination={pagination}
			>
				<EmptyState>
					<h3>There are no contacts in this group yet.</h3>
					<div>
						<Link
							to="./edit"
							className={cn(
								buttonVariants({variant: 'link'}),
								'group flex flex-col items-center justify-center gap-4 h-auto text-secondary-700 hover:text-primary',
							)}
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span
								className={cn(
									buttonVariants({variant: 'primary'}),
									'text-center',
								)}
							>
								Add contacts now
							</span>
						</Link>
					</div>
				</EmptyState>
			</ContactsTable>
		</div>
	)
}
