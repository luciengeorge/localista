import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet, useLoaderData, useLocation} from '@remix-run/react'
import {EventFloatingMenu} from '~/components/events/event-floating-menu'
import {H2} from '~/components/ui/heading'
import {TabsLink} from '~/components/ui/tabs'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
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

export default function PagesAnalytics() {
	const location = useLocation()
	const {event} = useLoaderData<typeof loader>()

	return (
		<>
			<div className="flex flex-col">
				<H2 className="mb-1 sm:mb-3">Pages Analytics</H2>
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
