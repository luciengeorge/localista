import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {data} from 'react-router'
import type {Route} from './+types/index'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: Route.LoaderArgs) {
	await requireUser(request)
	const {id: eventId} = params
	if (!eventId) {
		return data(
			{
				status: 'error',
				message: 'Event ID is required',
			} as const,
			{
				status: 400,
			},
		)
	}
	const searchQuery = new URL(request.url).searchParams.get('search')
	const query = searchQuery
		?.trim()
		.replace(/(\s+|\W+)/g, ' ')
		.split(/\s+/)
		.filter(Boolean)
		.join(' & ')
	const guests = await prisma.guest.findMany({
		where: {
			eventId,
			...(query
				? {
						contact: {
							OR: [
								{firstName: {search: query}},
								{lastName: {search: query}},
								{email: {search: query}},
							],
						},
					}
				: {}),
		},
		select: {
			id: true,
			rsvp: true,
			contact: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true,
				},
			},
		},
	})
	return data({status: 'success', guests} as const, {
		status: 200,
	})
}
