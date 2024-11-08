import {UserGroupIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {Group} from '~/components/group'
import {H1} from '~/components/h1'
import {buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {cn} from '~/utils/misc'

export const meta: MetaFunction = ({matches}) => {
	const parentMeta = matches
		.filter(match => match.id === 'root')
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta => 'name' in meta && !['og:title'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Groups | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Groups | Localista',
		},
	]
}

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
					firstName: true,
					lastName: true,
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

	return {groups}
}

export default function Groups() {
	const {groups} = useLoaderData<typeof loader>()

	return (
		<>
			<div className="flex flex-col h-full grow">
				<div className="sm:flex sm:items-center sm:justify-between mb-3">
					<H1 className="mb-0">Groups</H1>
					<Link to="./new" className={cn(buttonVariants({variant: 'primary'}))}>
						New Group
					</Link>
				</div>
				{groups.length > 0 ? (
					<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{groups.map(group => (
							<Group group={group} key={group.id} />
						))}
					</div>
				) : (
					<div className="size-full grow flex flex-col items-center justify-center gap-3">
						<Card>
							<CardHeader className="items-center">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<UserGroupIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
							</CardHeader>
							<CardContent className="flex flex-col gap-10 items-center justify-center">
								<span>You don't have any groups yet</span>
							</CardContent>
							<CardFooter>
								<Link to="./new" className={cn(buttonVariants(), 'w-full')}>
									Create your first group now
								</Link>
							</CardFooter>
						</Card>
					</div>
				)}
			</div>
			<Outlet />
		</>
	)
}
