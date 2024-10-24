import {type Event} from '@prisma/client'
import {useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type action as guestsAction} from '~/routes/events+/$id_+/guests'
import {MenubarItem} from './ui/menubar'

export function EventMenuBarItem({
	selectedContactIds,
	event,
}: {
	selectedContactIds: string[]
	event: Pick<Event, 'id' | 'title'>
}) {
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof guestsAction>()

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
				action: `/events/${event.id}/guests`,
			})
		},
		[fetcher, csrfToken, selectedContactIds, redirectTo, event.id],
	)

	return (
		<MenubarItem
			className="cursor-pointer"
			key={event.id}
			onClick={handleOnClick}
			disabled={selectedContactIds.length === 0 || fetcher.state !== 'idle'}
		>
			Add to {event.title}
		</MenubarItem>
	)
}
