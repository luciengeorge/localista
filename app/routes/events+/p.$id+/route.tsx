import {prisma} from '@/utils/data/db.server'
import {invariantResponse} from '@epic-web/invariant'
import {Outlet} from 'react-router'
import {EventType} from '~/prisma/client'
import {type Route} from './+types/route'

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)(\/.*)?$/

export async function loader({params}: Route.LoaderArgs) {
	const id = params.id

	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			type: true,
			eventConfig: {
				select: {
					bgColor: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	invariantResponse(event.type === EventType.OWNED, 'No event pages found', {
		status: 404,
	})

	return {
		eventId: event.id,
		eventConfig: event.eventConfig,
	}
}

export default function PublicEventPathBase() {
	return (
		<div className="w-full flex justify-center relative">
			<Outlet />
		</div>
	)
}
