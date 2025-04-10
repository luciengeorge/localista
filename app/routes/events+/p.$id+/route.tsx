import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {prisma} from '~/utils/data/db.server'

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)(\/.*)?$/

export async function loader({request, params}: LoaderFunctionArgs) {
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
