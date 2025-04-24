import {invariantResponse} from '@epic-web/invariant'
import {Outlet, useLocation} from 'react-router'
import {EventFloatingMenu} from '~/components/events/event-floating-menu'
import {TabsLink} from '~/components/ui/tabs'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import type {Route} from './+types/route'

export async function loader({request, params}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
		select: {
			id: true,
			title: true,
			clientId: true,
			type: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									reviewStatus: 'APPROVED',
								},
								{event: {waitlistEnabledAt: null}},
							],
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {event}
}

export default function PagesAnalytics({loaderData}: Route.ComponentProps) {
	const location = useLocation()
	const {event} = loaderData

	return (
		<>
			<div className="flex flex-col">
				<h2 className="mb-1 sm:mb-3">Pages Analytics</h2>
				<nav className="flex gap-x-8 grow items-center relative overflow-x-auto mb-2">
					<TabsLink
						to={`/events/${event.id}/analytics/pages/landing`}
						prefetch="intent"
						active={location.pathname?.includes('landing')}
					>
						Landing Page
					</TabsLink>
					<TabsLink
						to={`/events/${event.id}/analytics/pages/register`}
						prefetch="intent"
						active={location.pathname?.includes('register')}
					>
						Registration Page
					</TabsLink>
				</nav>
				<Outlet />
			</div>
			<EventFloatingMenu
				eventId={event.id}
				eventType={event.type}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
			/>
		</>
	)
}
