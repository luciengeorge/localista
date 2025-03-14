import {Bookmark02Icon} from '@hugeicons/react'
import {type Group} from '@prisma/client'
import {useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {GROUP_PATH_REGEX} from '~/routes/api+/groups+'
import {type action as membersAction} from '~/routes/api+/groups+/$id.members'
import {cn} from '~/utils/misc/misc'
import {MenubarItem, MenubarSeparator} from './ui/menubar'

type GroupType = Pick<Group, 'id' | 'name'>

export function GroupMenuBarItem({
	group,
	groups,
	selectedContactIds,
}: {
	group: GroupType
	groups: GroupType[]
	selectedContactIds: string[]
}) {
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const groupId = redirectTo?.match(GROUP_PATH_REGEX)?.groups?.groupId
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
		<>
			<MenubarItem
				className={cn(
					'cursor-pointer flex items-center gap-1 justify-between',
					{
						'font-semibold': groupId === group.id,
					},
				)}
				key={group.id}
				onClick={handleOnClick}
				disabled={selectedContactIds.length === 0 || fetcher.state !== 'idle'}
			>
				<span>Add to {group.name}</span>
				{groupId === group.id ? (
					<Bookmark02Icon className="size-4 text-primary" variant="solid" />
				) : null}
			</MenubarItem>
			{groupId === group.id && groups.length > 1 ? <MenubarSeparator /> : null}
		</>
	)
}
