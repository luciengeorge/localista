import {useNavigate} from '@remix-run/react'
import {GroupIcon} from '~/components/icons/group_icon'
import {GroupForm, action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {useEffect, useState} from 'react'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'

export {action}

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return {}
})

export default function GroupNew() {
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = (value: boolean) => {
		setOpen(value)
		if (!value) {
			setTimeout(() => navigate('/groups'), 200)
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
					<DialogTitle>Create a new group</DialogTitle>
				</DialogHeader>
				<GroupForm />
			</DialogContent>
		</Dialog>
	)
}
