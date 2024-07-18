import {defer, type LoaderFunctionArgs} from '@remix-run/node'
import {Await, useLoaderData} from '@remix-run/react'
import {Suspense, useState} from 'react'
import {GroupForm} from '~/components/group_form'
import {GroupRow} from '~/components/group_row'
import {Button} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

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
	const groups = await prisma.group.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			name: true,
			updatedAt: true,
			_count: {
				select: {members: true},
			},
			user: {
				select: {
					id: true,
					name: true,
				},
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

	return defer({groups, contacts})
}

export default function Groups() {
	const {groups, contacts} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	console.log(contacts)
	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center sm:justify-between mb-3">
				<h2 className="heading">Groups</h2>
				<Suspense>
					<Button onClick={() => setOpen(true)}>New Group</Button>
					<Await resolve={contacts}>
						{contacts => (
							<GroupForm open={open} setOpen={setOpen} contacts={contacts} />
						)}
					</Await>
				</Suspense>
			</div>
			<ul className="divide-y divide-gray-100">
				{groups.map(group => (
					<GroupRow group={group} key={group.id} />
				))}
			</ul>
		</div>
	)
}
