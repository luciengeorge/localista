import {Bookmark02Icon} from '@hugeicons/react'
import {type Event} from '@prisma/client'
import {useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {EVENT_PATH_REGEX} from '~/routes/events+/$id'
import {type action as guestsAction} from '~/routes/events+/$id_+/guests'
import {cn} from '~/utils/misc'
import {MenubarItem, MenubarSeparator} from './ui/menubar'

type EventType = Pick<Event, 'id' | 'title'>

export function EventMenuBarItem({
	selectedContactIds,
	event,
	events,
}: {
	selectedContactIds: string[]
	event: EventType
	events: EventType[]
}) {
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const eventId = redirectTo?.match(EVENT_PATH_REGEX)?.groups?.eventId
	const csrfToken = useAuthenticityToken()
	const fetcher = useFetcher<typeof guestsAction>()
	console.log(redirectTo?.match(EVENT_PATH_REGEX)?.groups?.eventId, event.id)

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
		[csrfToken, redirectTo, fetcher, event.id, selectedContactIds],
	)

	return (
		<>
			<MenubarItem
				className={cn(
					'cursor-pointer flex items-center gap-1 justify-between',
					{
						'font-semibold': eventId === event.id,
					},
				)}
				key={event.id}
				onClick={handleOnClick}
				disabled={selectedContactIds.length === 0 || fetcher.state !== 'idle'}
			>
				<span>Add to {event.title}</span>
				{eventId === event.id ? (
					<Bookmark02Icon className="size-4 text-primary" variant="solid" />
				) : null}
			</MenubarItem>
			{eventId === event.id && events.length > 1 ? <MenubarSeparator /> : null}
		</>
	)
}
