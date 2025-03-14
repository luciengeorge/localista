import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = new URL(request.url).searchParams.get('eventId')

	if (eventId) {
		const [selectedEvent, otherEvents] = await Promise.all([
			prisma.event.findUnique({
				where: {
					id: eventId,
					clientId: client.id,
				},
				select: {id: true, title: true},
			}),
			prisma.event.findMany({
				where: {
					clientId: client.id,
					id: {not: eventId},
					endDate: {gt: new Date()},
					cancelledAt: null,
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
		where: {
			clientId: client.id,
			endDate: {gt: new Date()},
			cancelledAt: null,
		},
		select: {id: true, title: true},
		orderBy: {startDate: 'desc'},
	})

	return {events}
}
