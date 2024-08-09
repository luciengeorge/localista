import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {GroupRow} from '~/components/group_row'
import {UserGroupIcon} from '~/components/icons/user_group_icon'
import {buttonVariants} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {cn} from '~/utils/misc'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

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

	return json({groups})
}

export default function Groups() {
	const {groups} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col h-full max-w-4xl mx-auto">
			<div className="sm:flex sm:items-center sm:justify-between mb-10">
				<h1>Groups</h1>
				<Link to="./new" className={cn(buttonVariants({variant: 'primary'}))}>
					New Group
				</Link>
			</div>
			{groups.length > 0 ? (
				<ul className="divide-y divide-gray-100">
					{groups.map(group => (
						<GroupRow group={group} key={group.id} />
					))}
				</ul>
			) : (
				<div className="w-full h-full flex flex-col items-center justify-center gap-3">
					<UserGroupIcon className="size-24" />
					<h3>You don't have any groups yet</h3>
					<Link
						to="./new"
						className={buttonVariants({variant: 'primary', size: 'xl'})}
					>
						<span className="text-center">Create your first group now</span>
					</Link>
					.
				</div>
			)}
		</div>
	)
}
