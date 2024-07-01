import {invariantResponse} from '@epic-web/invariant'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {Button} from '~/components/button'
import {ContactPanel} from '~/components/contact_panel'
import {ContactRow} from '~/components/contact_row'
import {GroupForm} from '~/components/group_form'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {isEmpty} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Group ID is required', {status: 400})

	const group = await prisma.group.findUnique({
		where: {id, clientId: client.id},
		select: {
			id: true,
			name: true,
			_count: {
				select: {members: true},
			},
			members: {
				select: {
					contact: {
						omit: {
							createdAt: true,
							updatedAt: true,
							clientId: true,
							accountId: true,
						},
						include: {
							image: {
								select: {
									id: true,
									variants: {
										select: {
											url: true,
										},
									},
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(group, 'Not Found', {status: 404})

	const visibleColumns = ['email', 'firstName', 'lastName']

	return json({group, visibleColumns})
}

export async function action({request, params}: ActionFunctionArgs) {
	const client = await requireClient(request)
	await requireUser(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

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
	const {group, visibleColumns} = useLoaderData<typeof loader>()
	const [contactId, setContactId] = useState<string | null>(null)
	const [open, setOpen] = useState(false)
	const contacts = group.members.map(member => member.contact)

	return (
		<div className="flex flex-col h-[calc(100dvh-172px)]">
			<h2 className="heading">{group.name}</h2>
			{isEmpty(contacts) ? (
				<div className="grow flex flex-col items-center justify-center gap2">
					<h3>There are no contacts in this group yet.</h3>
					<div>
						<Button
							onClick={() => setOpen(true)}
							variant="link"
							className="group flex flex-col items-center justify-center gap-4 h-auto"
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">Add a contact now</span>
						</Button>
						<GroupForm open={open} setOpen={setOpen} group={group} />
					</div>
				</div>
			) : (
				<div className="mt-8 relative flex flex-col">
					<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8 overflow-y-scroll overflow-x-scroll">
						<div className="inline-block w-full align-middle sm:px-6 lg:px-8 overflow-x-scroll">
							<table className="divide-y divide-gray-300 w-full table-auto overflow-x-scroll">
								<thead>
									<tr>
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 pl lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950 sm:pl-0"
										>
											<span className="sr-only">Photo</span>
										</th>
										{visibleColumns.map(column => (
											<th
												key={column}
												scope="col"
												className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
											>
												{capitalCase(column)}
											</th>
										))}
										<th
											scope="col"
											className="border-b border-secondary-100 bg-secondary-100 px-3 py-3 text-xs"
										>
											<span className="sr-only">actions</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{contacts.map((contact, index) => (
										<ContactRow
											key={contact.id}
											contact={contact}
											total={contacts.length}
											index={index}
											customFields={[]}
											setContactId={setContactId}
											visibleColumns={visibleColumns}
										/>
									))}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
			<ContactPanel contactId={contactId} setContactId={setContactId} />
		</div>
	)
}
