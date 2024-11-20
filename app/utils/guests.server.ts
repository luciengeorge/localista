import {Rsvp} from '@prisma/client'
import {type z} from 'zod'
import {TabsSchema} from '~/routes/events+/$id+/guests'
import {prisma} from './db.server'

export async function getGuests({
	eventId,
	searchQuery,
	tab,
}: {
	eventId: string
	searchQuery?: string | null
	tab?: z.infer<typeof TabsSchema>
}) {
	const filter = {
		...(searchQuery
			? {
					contact: {
						OR: [
							{firstName: {search: searchQuery}},
							{lastName: {search: searchQuery}},
							{email: {search: searchQuery}},
							{instagramHandle: {search: searchQuery}},
						],
					},
				}
			: {}),
		...(tab === TabsSchema.Values.going
			? {rsvp: Rsvp.YES}
			: tab === TabsSchema.Values.notGoing
				? {rsvp: Rsvp.NO}
				: tab === TabsSchema.Values.checkedIn
					? {
							eventCheckIns: {
								some: {
									checkedOutAt: null,
								},
							},
						}
					: TabsSchema.Values.checkedOut
						? {
								eventCheckIns: {
									some: {},
									every: {
										checkedOutAt: {
											not: null,
										},
									},
								},
							}
						: {}),
	}

	const guests = await prisma.guest.findMany({
		where: {
			eventId: eventId,
			...filter,
		},
		select: {
			id: true,
			rsvp: true,
			channel: true,
			eventCheckIns: {
				where: {
					eventId: eventId,
				},
				select: {
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
			contact: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true,
					instagramHandle: true,
					phone: true,
					preferredCommunicationChannel: true,
					image: {
						select: {
							id: true,
							variants: {
								select: {
									url: true,
								},
							},
						},
					},
				},
			},
		},
		orderBy: [
			{rsvp: 'asc'},
			{
				contact: {
					firstName: 'asc',
				},
			},
			{
				contact: {
					lastName: 'asc',
				},
			},
		],
	})

	const invitedCount = prisma.guest
		.count({
			where: {
				eventId: eventId,
			},
		})
		.then(res => res)

	const goingCount = prisma.guest
		.count({
			where: {
				eventId: eventId,
				rsvp: Rsvp.YES,
			},
		})
		.then(res => res)

	const notGoingCount = prisma.guest
		.count({
			where: {
				eventId: eventId,
				rsvp: Rsvp.NO,
			},
		})
		.then(res => res)

	const checkedInCount = prisma.guest
		.count({
			where: {
				eventId: eventId,
				eventCheckIns: {
					some: {
						checkedOutAt: null,
					},
				},
			},
		})
		.then(res => res)

	const checkedOutCount = prisma.guest
		.count({
			where: {
				eventId: eventId,
				eventCheckIns: {
					some: {},
					every: {
						checkedOutAt: {
							not: null,
						},
					},
				},
			},
		})
		.then(res => res)

	return {
		guests,
		invitedCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
	}
}
