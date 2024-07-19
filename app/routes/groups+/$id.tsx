import {invariantResponse} from '@epic-web/invariant'
import {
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
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {ContactPanel} from '~/components/contact_panel'
import {ContactAddIcon} from '~/components/icons/contact_add_icon'
import {EditIcon} from '~/components/icons/edit_icon'
import {MemberRow} from '~/components/member_row'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, isEmpty} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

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
			_count: {
				select: {members: true},
			},
			members: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
							email: true,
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
	const {group, visibleColumns} = useLoaderData<typeof loader>()
	const [contactId, setContactId] = useState<string | null>(null)
	const members = group.members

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
			{isEmpty(members) ? (
				<div className="grow flex flex-col items-center justify-center gap2">
					<h3>There are no contacts in this group yet.</h3>
					<div>
						<Link
							to="./edit"
							className={cn(
								buttonVariants({variant: 'link'}),
								'group flex flex-col items-center justify-center gap-4 h-auto',
							)}
						>
							<ContactAddIcon className="mx-auto w-24 h-24" />
							<span className="text-center">Add a contact now</span>
						</Link>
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
									{members.map((member, index) => (
										<MemberRow
											key={member.id}
											member={member}
											total={members.length}
											index={index}
											setContactId={setContactId}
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
