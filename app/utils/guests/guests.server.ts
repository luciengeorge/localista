import {TabsSchema} from '@/routes/events+/$id+/guests'
import {upsertCommunicationTask} from '@/tasks/upsert-communication-task'
import {
	Channel,
	type Prisma,
	type PrismaClient,
	ReviewStatus,
	Rsvp,
} from '@prisma/client'
import {type DefaultArgs} from '@prisma/client/runtime/library'
import {type z} from 'zod'
import {CAMPAIGN_TEMPLATES} from '../communication/emails/schemas'
import {ContactSchema} from '../contacts/schemas'
import {prisma} from '../data/db.server'
import {StripePaymentIntentStatusSchema} from '../stripe/schemas'

export async function getGuests({
	eventId,
	waitlistEnabledAt,
	searchQuery,
	tab,
	showAllLeads,
	userId,
	isThirdPartyEvent,
	showCustomFields,
}: {
	eventId: string
	waitlistEnabledAt: Date | null
	searchQuery?: string | null
	tab?: z.infer<typeof TabsSchema>
	showCustomFields?: boolean
	showAllLeads?: boolean
	userId: string
	isThirdPartyEvent: boolean
}) {
	const query = searchQuery
		?.trim()
		.replace(/(\s+|\W+)/g, ' ')
		.split(/\s+/)
		.filter(Boolean)
		.join(' & ')
	const waitlistFilter: Prisma.GuestWhereInput = {
		...(waitlistEnabledAt
			? {
					reviewedAt: {
						not: null,
					},
					reviewedById: {
						not: null,
					},
					reviewStatus: ReviewStatus.APPROVED,
				}
			: {}),
	}
	const filter: Prisma.GuestWhereInput = {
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
		...(isThirdPartyEvent && !showAllLeads
			? {OR: [{scans: {some: {userId}}}, {contact: {ownerId: userId}}]}
			: {}),
		...(tab === TabsSchema.Values.invited
			? waitlistFilter
			: tab === TabsSchema.Values.waitlist
				? {
						reviewedAt: null,
						reviewedBy: null,
						reviewStatus: ReviewStatus.PENDING,
					}
				: tab === TabsSchema.Values.going
					? {rsvp: Rsvp.YES, ...waitlistFilter}
					: tab === TabsSchema.Values.notGoing
						? {rsvp: Rsvp.NO, ...waitlistFilter}
						: tab === TabsSchema.Values.checkedIn
							? {
									eventCheckIns: {
										some: {
											checkedOutAt: null,
										},
									},
									...waitlistFilter,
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
										...waitlistFilter,
									}
								: tab === TabsSchema.Values.rejected
									? {
											reviewedAt: {
												not: null,
											},
											reviewedById: {
												not: null,
											},
											reviewStatus: ReviewStatus.REJECTED,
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
			rsvpedAt: true,
			channel: true,
			eventId: true,
			reviewedAt: true,
			reviewedBy: true,
			reviewStatus: true,
			createdAt: true,
			scans: {
				distinct: ['userId', 'guestId'],
				select: {
					userId: true,
					scannedAt: true,
				},
				orderBy: {
					scannedAt: 'asc',
				},
			},
			eventCheckIns: {
				where: {
					eventId,
				},
				select: {
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
			payments: {
				where: {
					status: StripePaymentIntentStatusSchema.Values.succeeded,
					eventId,
				},
				select: {
					id: true,
					status: true,
				},
			},
			contact: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true,
					instagramHandle: true,
					leadType: true,
					phone: true,
					preferredCommunicationChannel: true,
					crmId: true,
					crmProvider: true,
					clientId: true,
					...(showCustomFields && {contactCustomFields: true}),
					contactCustomFields: true,
					company: {
						select: {
							id: true,
							name: true,
						},
					},
					companyPosition: true,
					owner: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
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
			...((tab === TabsSchema.Values.recentlyScanned
				? [
						{
							updatedAt: 'desc',
						},
					]
				: tab === TabsSchema.Values.waitlist
					? [{rsvpedAt: 'asc'}]
					: []) as Record<string, Prisma.SortOrder>[]),
			{rsvp: 'asc'},
			{contact: {firstName: 'asc'}},
			{contact: {lastName: 'asc'}},
		],
	})

	const invitedCount = prisma.guest
		.count({
			where: {
				eventId,
				...waitlistFilter,
			},
		})
		.then(res => res)

	const waitlistCount = waitlistEnabledAt
		? prisma.guest
				.count({
					where: {
						event: {
							id: eventId,
							waitlistEnabledAt: {
								not: null,
							},
						},
						...(waitlistEnabledAt
							? {
									reviewedAt: null,
									reviewedById: null,
									reviewStatus: ReviewStatus.PENDING,
								}
							: {}),
					},
				})
				.then(res => res)
		: Promise.resolve(0)

	const rejectedCount = waitlistEnabledAt
		? prisma.guest
				.count({
					where: {
						eventId,
						reviewStatus: ReviewStatus.REJECTED,
					},
				})
				.then(res => res)
		: Promise.resolve(0)

	const goingCount = prisma.guest
		.count({
			where: {
				eventId,
				rsvp: Rsvp.YES,
				...waitlistFilter,
			},
		})
		.then(res => res)

	const notGoingCount = prisma.guest
		.count({
			where: {
				eventId,
				rsvp: Rsvp.NO,
				...waitlistFilter,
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
				...waitlistFilter,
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
				...waitlistFilter,
			},
		})
		.then(res => res)

	const recentlyScannedCount = prisma.guest
		.count({
			where: {
				eventId,
				...(isThirdPartyEvent && !showAllLeads
					? {OR: [{scans: {some: {userId}}}, {contact: {ownerId: userId}}]}
					: {}),
			},
		})
		.then(res => res)

	return {
		guests,
		invitedCount,
		waitlistCount,
		goingCount,
		notGoingCount,
		checkedInCount,
		checkedOutCount,
		rejectedCount,
		recentlyScannedCount,
	}
}

export async function getGuestListColumnsOrder(eventId: string) {
	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
		},
		select: {
			guestListColumnsOrder: true,
		},
	})

	if (!event) throw new Error('Event not found')
	return event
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
							id: true,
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
		id: undefined,
	}))

	const customFieldNames = (event.client.customFields ?? []).map(f => f.name)
	const customFields = customFieldNames.map((f, index) => ({
		name: f,
		hidden: hiddenFieldNames.includes(f),
		custom: true,
		id: event.client.customFields[index]?.id,
	}))

	return [...baseFields, ...customFields]
}

export async function upsertGuest({
	tx,
	eventId,
	contactId,
	rating,
	reviewedById,
	shouldCheckIn,
}: {
	tx: Omit<
		PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>,
		'$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
	>
	eventId: string | undefined
	contactId: string
	rating: number | undefined
	reviewedById: string
	shouldCheckIn: boolean
}) {
	if (!eventId) return null

	const guest = await tx.guest.upsert({
		where: {
			eventId_contactId: {
				eventId,
				contactId,
			},
		},
		create: {
			contactId,
			eventId,
			channel: Channel.EMAIL,
			rating,
			reviewStatus: ReviewStatus.APPROVED,
			reviewedAt: new Date(),
			reviewedById,
			rsvp: Rsvp.YES,
		},
		update: {
			channel: Channel.EMAIL,
			rating,
			reviewStatus: ReviewStatus.APPROVED,
			reviewedAt: new Date(),
			reviewedById,
		},
		select: {
			id: true,
			notes: true,
			eventCheckIns: {
				select: {checkedInAt: true, checkedOutAt: true},
			},
		},
	})

	const existingCheckIn = shouldCheckIn
		? guest.eventCheckIns.find(
				checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
			)
		: null
	if (shouldCheckIn && !existingCheckIn) {
		await tx.eventCheckIn.create({
			data: {
				guestId: guest.id,
				eventId,
				checkedInAt: new Date(),
				checkedOutAt: null,
			},
		})
	}
	const eventTemplates = await tx.template.findMany({
		where: {
			eventId,
			type: {in: CAMPAIGN_TEMPLATES},
		},
		select: {
			id: true,
		},
	})
	if (eventTemplates.length > 0) {
		upsertCommunicationTask.batchTrigger(
			eventTemplates.map(template => ({
				payload: {
					guestId: guest.id,
					templateId: template.id,
				},
			})),
		)
	}
	return guest
}
