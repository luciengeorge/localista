import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = new URL(request.url).searchParams.get('eventId')

	if (eventId) {
		const [selectedEvent, otherEvents] = await Promise.all([
			prisma.event.findUnique({
				where: {
					id: eventId,
					clientId: client.id,
					campaignSentAt: null,
				},
				select: {id: true, title: true},
			}),
			prisma.event.findMany({
				where: {
					clientId: client.id,
					campaignSentAt: null,
					id: {not: eventId},
					OR: [{endDate: {gt: new Date()}}, {draft: true}],
				},
				select: {id: true, title: true},
				orderBy: {startDate: 'desc'},
			}),
		])

		return {
			events: selectedEvent ? [selectedEvent, ...otherEvents] : otherEvents,
		}
	}

	const events = await prisma.event.findMany({
		where: {clientId: client.id, campaignSentAt: null},
		select: {id: true, title: true},
		orderBy: {startDate: 'desc'},
	})

	return {events}
}
