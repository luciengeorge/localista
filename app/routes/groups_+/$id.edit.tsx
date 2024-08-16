import {invariantResponse} from '@epic-web/invariant'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {GroupIcon} from '~/components/icons/group_icon'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {GroupForm, action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export const loader = defineLoader(async ({request, params}) => {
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
})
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
				<DialogHeader className="flex-row gap-3 items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
						<GroupIcon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<DialogTitle>Edit group</DialogTitle>
				</DialogHeader>
				<GroupForm group={group} />
			</DialogContent>
		</Dialog>
	)
}
