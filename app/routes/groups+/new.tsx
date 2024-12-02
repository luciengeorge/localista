import {useNavigate} from '@remix-run/react'
import {GroupForm, action} from '~/routes/groups+/__group_form'
import {requireUser} from '~/utils/auth.server'

import {UserGroupIcon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useEffect, useState} from 'react'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {PROD_DOMAIN} from '~/root'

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
			title: 'New Group | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'New Group | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/groups/new`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return {}
}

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
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<UserGroupIcon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Create a new group</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<GroupForm />
			</DialogContent>
		</Dialog>
	)
}
