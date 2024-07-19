import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {GroupIcon} from '~/components/icons/group_icon'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {GroupForm, action} from './__group_form'

export {action}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const groupId = params.id
	invariantResponse(groupId, 'Group ID is required', {status: 400})

	const group = await prisma.group.findUnique({
		where: {id: groupId, clientId: client.id},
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

	const contacts = await prisma.contact.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	return json({group, contacts})
}

export default function EditGroup() {
	const {contacts, group} = useLoaderData<typeof loader>()
	return (
		<div className="grid md:grid-cols-3 h-full">
			<div className="col-start-2 w-full my-auto border border-primary p-3 rounded-lg bg-white/50">
				<div className="flex flex-col items-start justify-center">
					<div className="flex items-center gap-3 mb-4">
						<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
							<GroupIcon
								className="h-6 w-6 text-primary-600"
								aria-hidden="true"
							/>
						</div>
						<h2 className="heading">Create a new group</h2>
					</div>
					<GroupForm contacts={contacts} group={group} />
				</div>
			</div>
		</div>
	)
}
