import {HUBSPOT_PROVIDER_NAME} from '@/components/provider-connection-form'
import {prisma} from '@/utils/data/db.server'
import {HubspotClient} from '@/utils/hubspot/api-client.server'
import {isPropertyChangeEvent} from '@/utils/hubspot/helpers.server'
import {
	HUBSPOT_MEETING_OBJECT_TYPE_ID,
	type HubspotContactType,
	type HubspotWebhookEvent,
	HubspotWebhookEventSchema,
} from '@/utils/hubspot/schemas'
import {logger, schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {type Prisma} from '~/prisma/client'

export const handleHubspotWebhookTask = schemaTask({
	id: 'handle-hubspot-webhook',
	schema: z.object({
		data: z.array(HubspotWebhookEventSchema).or(HubspotWebhookEventSchema),
	}),
	async run({data}) {
		const events = Array.isArray(data) ? data : [data]

		if (events.length === 0) {
			logger.info('No events to process')
			return
		}

		const sortedEvents = [
			...events.filter(
				event => event.objectTypeId === HUBSPOT_MEETING_OBJECT_TYPE_ID,
			),
		].sort((a, b) => a.occurredAt - b.occurredAt)
		if (sortedEvents.length === 0) {
			logger.info(
				'No events to process after filtering for objectTypeId "0-47"',
			)
			return
		}

		logger.info(
			`Processing ${sortedEvents.length} events with objectTypeId '0-47'`,
		)

		const eventsByPortalId = sortedEvents.reduce<
			Record<number, HubspotWebhookEvent[]>
		>((acc, event) => {
			if (!acc[event.portalId]) {
				acc[event.portalId] = []
			}
			acc[event.portalId]?.push(event)
			return acc
		}, {})

		for (const [portalIdStr, portalEvents] of Object.entries(
			eventsByPortalId,
		)) {
			const portalId = Number(portalIdStr)
			const connection = await prisma.connection.findFirst({
				where: {
					providerName: HUBSPOT_PROVIDER_NAME,
					extra: {
						path: ['portalId'],
						equals: portalId,
					},
				},
				select: {
					id: true,
					providerId: true,
					client: {
						select: {
							id: true,
							users: {
								select: {
									id: true,
									email: true,
								},
							},
						},
					},
				},
			})

			if (!connection || !connection.client) {
				logger.error(`No connection found for Hubspot portal ID: ${portalId}`)
				continue
			}

			const clientId = connection.client.id
			const hubspotClient = new HubspotClient(connection.providerId)
			const eventsByObjectId = portalEvents.reduce<
				Record<number, HubspotWebhookEvent[]>
			>((acc, event) => {
				if (!acc[event.objectId]) {
					acc[event.objectId] = []
				}
				acc[event.objectId]?.push(event)
				return acc
			}, {})

			for (const [objectIdStr, objectEvents] of Object.entries(
				eventsByObjectId,
			)) {
				const objectId = Number(objectIdStr)
				const sortedObjectEvents = [...objectEvents]
					.sort((a, b) => a.occurredAt - b.occurredAt)
					.map(event => {
						if (
							isPropertyChangeEvent(event) &&
							(event.propertyName.includes('_time') ||
								event.propertyName === 'hs_timestamp') &&
							!isNaN(Number(event.propertyValue))
						) {
							return {
								...event,
								propertyValue: new Date(
									Number(event.propertyValue),
								).toISOString(),
							}
						}
						return event
					})

				for (const event of sortedObjectEvents) {
					logger.info(event.subscriptionType)
					switch (event.subscriptionType) {
						case 'object.creation':
						case 'object.propertyChange':
						case 'object.restore': {
							const hubspotMeeting = await hubspotClient.getMeeting(
								event.objectId,
							)
							if (!hubspotMeeting) {
								logger.error(`No meeting found for object ID ${objectId}`)
								continue
							}
							const owner = await hubspotClient.getOwner(
								hubspotMeeting.properties.hubspot_owner_id,
							)

							if (!owner) {
								logger.error(`No owner found for Hubspot meeting ${objectId}`)
								continue
							}

							const meetingLink = hubspotMeeting.properties
								.hs_meeting_created_from_link_id
								? await prisma.meetingLink.findUnique({
										where: {
											connectionId: connection.id,
											organizerUserId: owner.userId.toString(),
											providerId:
												hubspotMeeting.properties.hs_meeting_created_from_link_id.toString(),
										},
										select: {
											id: true,
											slug: true,
											eventId: true,
										},
									})
								: null

							if (!meetingLink) {
								logger.error(
									`No meeting scheduler found for Hubspot owner ID: ${hubspotMeeting.properties.hubspot_owner_id}`,
								)
								continue
							}

							const hubspotContacts = (
								await Promise.all(
									hubspotMeeting.associations.contacts.results.map(contact =>
										hubspotClient.getContact(contact.id),
									),
								)
							).filter(
								(
									contact,
								): contact is HubspotContactType & {
									properties: {email: string}
								} => typeof contact?.properties?.email === 'string',
							)
							const contacts = await prisma.contact.findMany({
								where: {
									clientId: connection.client.id,
									guests: {
										some: {
											eventId: meetingLink.eventId,
										},
									},
									email: {
										in: hubspotContacts.map(
											contact => contact.properties.email,
										),
									},
								},
							})
							const startTime = new Date(
								hubspotMeeting.properties.hs_meeting_start_time,
							)
							const endTime = new Date(
								hubspotMeeting.properties.hs_meeting_end_time,
							)
							const timestamp = new Date(hubspotMeeting.properties.hs_timestamp)
							const data = {
								providerId: event.objectId.toString(),
								title: hubspotMeeting.properties.hs_meeting_title,
								startTime: startTime,
								endTime: endTime,
								location: hubspotMeeting.properties.hs_meeting_location,
								body: hubspotMeeting.properties.hs_meeting_body,
								outcome: hubspotMeeting.properties.hs_meeting_outcome,
								hubspotOwnerId: hubspotMeeting.properties.hubspot_owner_id,
								meetingLinkId: meetingLink.id,
								timezone: hubspotMeeting.properties.hs_timezone,
								timestamp,
							} satisfies
								| Prisma.MeetingUpsertArgs['create']
								| Prisma.MeetingUpsertArgs['update']
							const meeting = await prisma.meeting.upsert({
								where: {
									providerId: event.objectId.toString(),
									meetingLinkId: meetingLink.id,
								},
								create: data,
								update: data,
								select: {
									id: true,
								},
							})
							if (contacts.length > 0) {
								await Promise.all(
									contacts.map(contact =>
										prisma.meetingParticipant.upsert({
											where: {
												meetingId_contactId: {
													meetingId: meeting.id,
													contactId: contact.id,
												},
											},
											create: {
												meetingId: meeting.id,
												contactId: contact.id,
											},
											update: {},
										}),
									),
								)
							} else if (clientId) {
								prisma.$transaction(async tx => {
									await Promise.all(
										hubspotContacts.map(async contact => {
											const email = contact.properties.email
												.toLowerCase()
												.trim()
											const firstName = contact.properties.firstname.trim()
											const lastName = contact.properties.lastname.trim()
											const dbContact = await prisma.contact.upsert({
												where: {
													clientId_email: {
														email,
														clientId,
													},
												},
												create: {
													clientId,
													email,
													firstName,
													lastName,
													guests: {
														create: {
															eventId: meetingLink.eventId,
														},
													},
												},
												update: {
													guests: {
														create: {
															eventId: meetingLink.eventId,
														},
													},
												},
												select: {
													id: true,
												},
											})
											return tx.meetingParticipant.create({
												data: {
													meetingId: meeting.id,
													contactId: dbContact.id,
												},
											})
										}),
									)
								})
							}
							break
						}
						case 'object.deletion': {
							await prisma.meeting
								.delete({
									where: {
										providerId: event.objectId.toString(),
										meetingLink: {
											connectionId: connection.id,
										},
									},
								})
								.catch(error => {
									logger.error(
										`Error deleting meeting with providerId ${event.objectId}`,
										error,
									)
								}) // no-op
							break
						}
						default: {
							logger.info(`Unknown event type: ${event.subscriptionType}`)
							break
						}
					}
				}
			}
		}
	},
})
