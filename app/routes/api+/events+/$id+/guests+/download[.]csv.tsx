import {invariantResponse} from '@epic-web/invariant'
import { type ActionFunctionArgs } from 'react-router';
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const guests = await prisma.guest.findMany({
		where: {
			event: {
				id: eventId,
				clientId: client.id,
			},
		},
		select: {
			contact: {
				select: {
					preferredCommunicationChannel: true,
					email: true,
					firstName: true,
					lastName: true,
					phone: true,
					instagramHandle: true,
				},
			},
			rsvp: true,
			rsvpedAt: true,
			createdAt: true,
		},
	})

	const rows = guests.map(guest => {
		return [
			guest.contact.email,
			guest.contact.preferredCommunicationChannel,
			guest.contact.firstName,
			guest.contact.lastName,
			guest.contact.phone,
			guest.contact.instagramHandle,
			guest.rsvp,
			guest.rsvpedAt,
			guest.createdAt,
		]
	})

	const headers = [
		'Email',
		'Channel',
		'First Name',
		'Last Name',
		'Phone',
		'Instagram Handle',
		'RSVP',
		'RSVPed At',
		'Created At',
	]
	const csvContent = [headers, ...rows].join('\n')

	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv',
			'Content-Disposition': 'attachment; filename="guests.csv"',
		},
	})
}

export async function action() {
	throw new Response('Not Found', {status: 404})
}
