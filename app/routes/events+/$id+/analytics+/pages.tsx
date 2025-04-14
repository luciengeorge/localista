import {invariantResponse} from '@epic-web/invariant'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {EventFloatingMenu} from '~/components/events/event-floating-menu'
import {getEventEvents} from '~/utils/analytics/openpanel/openpanel-export.server'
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
			campaignSentAt: true,
			endDate: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
			type: true,
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									reviewStatus: ReviewStatus.APPROVED,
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

	const eventData = await getEventEvents(eventId, ['click', 'leave'])
	console.log(eventData)

	return {event, eventData}
}

export default function PagesAnalytics() {
	const {event} = useLoaderData<typeof loader>()

	return (
		<>
			<div>
				<h1>Pages Analytics</h1>
				<p>This is the pages analytics route.</p>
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
