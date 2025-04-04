import {Outlet} from '@remix-run/react'

import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export {action}

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({event}: {event: LoaderReturnType['event']}) => event.title,
	actions: (data: LoaderReturnType) => {
		const actions: {to: string; label: string; variant?: string}[] = [
			{
				to: `/events/${data.event.id}/edit`,
				label: 'edit event',
				variant: 'default',
			},
		]

		if (data.event.type === EventType.OWNED)
			actions.push({
				to: `/events/${data.event.id}?share=true`,
				label: 'share event',
			})

		return actions
	},
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			title: true,
			type: true,
			id: true,
		},
	})

	invariantResponse(event, 'event not found', {status: 404})

	return {event}
}

export default function Id() {
	return (
		<div className="flex flex-col">
			<Outlet />
		</div>
	)
}
