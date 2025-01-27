import {Rsvp} from '@prisma/client'
import {type z} from 'zod'
import {TabsSchema} from '~/routes/events+/$id+/guests'
import {ContactSchema} from '~/routes/import'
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
	const query = searchQuery?.trim().split(' ').join(' & ')
	const filter = {
		...(query
			? {
					contact: {
						OR: [
							{firstName: {search: query}},
							{lastName: {search: query}},
							{email: {search: query}},
							{instagramHandle: {search: query}},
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
					: tab === TabsSchema.Values.checkedOut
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
			eventId,
			...filter,
		},
		select: {
			id: true,
			rsvp: true,
			channel: true,
			eventId: true,
			eventCheckIns: {
				where: {
					eventId,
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
					crmId: true,
					crmProvider: true,
					clientId: true,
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
				eventId,
			},
		})
		.then(res => res)

	const goingCount = prisma.guest
		.count({
			where: {
				eventId,
				rsvp: Rsvp.YES,
			},
		})
		.then(res => res)

	const notGoingCount = prisma.guest
		.count({
			where: {
				eventId,
				rsvp: Rsvp.NO,
			},
		})
		.then(res => res)

	const checkedInCount = prisma.guest
		.count({
			where: {
				eventId,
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
				eventId,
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

export async function getGuestlistFieldInfos(eventId: string) {
	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			client: {
				select: {
					customFields: {
						select: {
							name: true,
						},
					},
				},
			},
			guestlistHiddenFields: true,
		},
	})

	if (!event) throw new Error('Event not found')

	const hiddenFieldNames = event.guestlistHiddenFields

	const baseFieldNames = Object.keys(ContactSchema.shape)
	const baseFields = baseFieldNames.map(f => ({
		name: f,
		hidden: hiddenFieldNames.includes(f),
		custom: false,
	}))

	const customFieldNames = (event.client.customFields ?? []).map(f => f.name)
	const customFields = customFieldNames.map(f => ({
		name: f,
		hidden: hiddenFieldNames.includes(f),
		custom: true,
	}))

	return [...baseFields, ...customFields]
}
