import {invariantResponse} from '@epic-web/invariant'
import {UserGroupIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {PROD_DOMAIN} from '~/root'
import {GroupForm, action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Edit Group | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Edit Group | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/groups/${data?.group.id}/edit`,
		},
	]
}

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

	return {group}
}
export default function EditGroup() {
	const {group} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = (value: boolean) => {
		setOpen(value)
		if (!value) {
			setTimeout(() => navigate(`/groups/${group.id}`), 200)
		}
	}

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<UserGroupIcon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Edit group</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<GroupForm group={group} />
			</DialogContent>
		</Dialog>
	)
}
