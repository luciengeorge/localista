import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {Outlet, redirect, useLocation} from 'react-router'
import EventMenu from '~/components/events/event-menu-new'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {type Route} from './+types/route'

export {action}

type LoaderReturnType = Exclude<Awaited<ReturnType<typeof loader>>, Response>

export const handle = {
	breadcrumb: ({event}: LoaderReturnType) => event.title,
	actions: ({event}: LoaderReturnType) => {
		const actions: {to: string; label: string; variant?: string}[] = [
			{
				to: `/events/${event.id}/edit`,
				label: 'edit event',
				variant: 'default',
			},
		]

		if (event.type === EventType.OWNED)
			actions.push({
				to: `/events/${event.id}?share=true`,
				label: 'share event',
			})

		return actions
	},
}

export async function loader({request, params}: Route.LoaderArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const url = new URL(request.url)
	const isExactPath = url.pathname === `/events/${eventId}`

	if (isExactPath) {
		return redirect(`/events/${eventId}/pages/landing`)
	}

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

export default function Id({loaderData}: Route.ComponentProps) {
	const {event} = loaderData
	const {pathname} = useLocation()

	return (
		<div className="flex flex-col">
			{!pathname.includes('edit') ? <EventMenu event={event} /> : null}
			<Outlet />
		</div>
	)
}
