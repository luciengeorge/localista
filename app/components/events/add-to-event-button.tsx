import {type action as guestsAction} from '@/routes/events+/$id+/guests'
import {EVENT_PATH_REGEX} from '@/routes/events+/$id+/route'
import {cn} from '@/utils/misc/misc'
import {Bookmark02Icon} from '@hugeicons/react'
import {type Event} from '@prisma/client'
import {useCallback} from 'react'
import {useFetcher, useSearchParams} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {DropdownMenuItem, DropdownMenuSeparator} from '../ui/dropdown-menu'

type EventType = Pick<Event, 'id' | 'title'>

export function EventDropdownMenuItem({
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
			<DropdownMenuItem
				className={cn(
					'flex cursor-pointer items-center justify-between gap-1',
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
			</DropdownMenuItem>
			{eventId === event.id && events.length > 1 ? (
				<DropdownMenuSeparator />
			) : null}
		</>
	)
}
