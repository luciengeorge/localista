import {Outlet} from '@remix-run/react'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({event}: {event: LoaderReturnType['event']}) => event.title,
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'default',
		},
		{
			to: `/events/${data.event.id}?share=true`,
			label: 'share event',
		},
	],
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			title: true,
			id: true,
		},
	})

	invariantResponse(event, 'event not found', {status: 404})

	return {event}
}

export default function Id() {
	return <Outlet />
}
