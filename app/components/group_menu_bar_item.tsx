import {type Group} from '@prisma/client'
import {useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type action as membersAction} from '~/routes/api+/groups+/$id.members'
import {MenubarItem} from './ui/menubar'

export function GroupMenuBarItem({
	group,
	selectedContactIds,
}: {
	group: Pick<Group, 'id' | 'name'>
	selectedContactIds: string[]
}) {
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof membersAction>()
	const handleOnClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
			e.preventDefault()
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			if (redirectTo) {
				formData.append('redirectTo', redirectTo)
			}
			for (const id of selectedContactIds) {
				formData.append('ids', id)
			}
			fetcher.submit(formData, {
				method: 'POST',
				action: `/api/groups/${group.id}/members`,
			})
		},
		[fetcher, csrfToken, selectedContactIds, redirectTo, group.id],
	)

	return (
		<MenubarItem
			className="cursor-pointer"
			key={group.id}
			onClick={handleOnClick}
			disabled={selectedContactIds.length === 0 || fetcher.state !== 'idle'}
		>
			Add to {group.name}
		</MenubarItem>
	)
}
