import {z} from 'zod'

export type HubspotMeetingLinkType = z.infer<typeof HubspotMeetingLinkSchema>
export type HubspotContactType = z.infer<typeof HubspotContactSchema>
export type HubspotWebhookEvent = z.infer<typeof HubspotWebhookEventSchema>

export const HUBSPOT_MEETING_OBJECT_TYPE_ID = '0-47'
export const HUBSPOT_CONTACT_OBJECT_TYPE_ID = '0-1'

export const HubspotExtraAuthSchema = z
	.object({
		portalId: z.number(),
	})
	.passthrough()

const HubspotWebhookEventBase = z.object({
	eventId: z.number(),
	subscriptionId: z.number(),
	portalId: z.number(),
	appId: z.number(),
	occurredAt: z.number(),
	attemptNumber: z.number(),
	objectId: z.number(),
	objectTypeId: z.string(),
	changeSource: z.string(),
})

export const HubspotWebhookEventSchema = z.discriminatedUnion(
	'subscriptionType',
	[
		HubspotWebhookEventBase.extend({
			subscriptionType: z.literal('object.propertyChange'),
			propertyName: z.string(),
			propertyValue: z.string(),
			isSensitive: z.boolean(),
		}),
		HubspotWebhookEventBase.extend({
			subscriptionType: z.literal('object.creation'),
			changeFlag: z.literal('CREATED'),
		}),
		HubspotWebhookEventBase.extend({
			subscriptionType: z.literal('object.merge'),
			newObjectId: z.number(),
			primaryObjectId: z.number(),
			mergedObjectIds: z.array(z.number()),
			numberOfPropertiesMoved: z.number(),
		}),
		HubspotWebhookEventBase.extend({
			subscriptionType: z.literal('object.deletion'),
			changeFlag: z.literal('DELETED'),
		}),
		HubspotWebhookEventBase.extend({
			subscriptionType: z.literal('object.restore'),
			changeFlag: z.literal('RESTORED'),
		}),
	],
)

const ContactAssociationSchema = z.object({
	id: z.string(),
	type: z.string(),
})

const HeadersSchema = z.record(z.string(), z.array(z.string()))

const HubspotMeetingSchema = z.object({
	id: z.string(),
	properties: z.object({
		hs_createdate: z.string().datetime(),
		hs_lastmodifieddate: z.string().datetime(),
		hs_meeting_body: z.string().nullable(),
		hs_meeting_end_time: z.string().datetime(),
		hs_meeting_location: z.string().nullable(),
		hs_meeting_location_type: z.string().nullable(),
		hs_meeting_outcome: z.string().nullable(),
		hs_meeting_start_time: z.string().datetime(),
		hs_meeting_title: z.string().nullable(),
		hs_meeting_created_from_link_id: z.string().nullable(),
		hs_object_id: z.string(),
		hs_timestamp: z.string().datetime(),
		hubspot_owner_id: z.string(),
		hs_timezone: z.string(),
	}),
	createdAt: z.string().datetime(),
	updatedAt: z.string().datetime(),
	archived: z.boolean().optional(),
	associations: z.object({
		contacts: z.object({
			results: z.array(ContactAssociationSchema),
		}),
	}),
})

export const HubspotReadMeetingResponseSchema = z.object({
	headers: HeadersSchema,
	result: HubspotMeetingSchema,
})

const HubspotOwnerSchema = z.object({
	id: z.string(),
	email: z.string().email(),
	type: z.string(),
	firstName: z.string(),
	lastName: z.string(),
	userId: z.number(),
	userIdIncludingInactive: z.number(),
	createdAt: z.string().datetime(),
	updatedAt: z.string().datetime(),
	archived: z.boolean(),
})

export const HubspotReadOwnerResponseSchema = z.object({
	headers: HeadersSchema,
	result: HubspotOwnerSchema,
})

const HubspotContactSchema = z.object({
	id: z.string(),
	properties: z.object({
		createdate: z.string().datetime(),
		lastmodifieddate: z.string().datetime(),
		email: z.string().email(),
		firstname: z.string(),
		lastname: z.string(),
		hs_object_id: z.string(),
	}),
	createdAt: z.string().datetime(),
	updatedAt: z.string().datetime(),
	archived: z.boolean(),
})

export const HubspotReadContactResponseSchema = z.object({
	headers: HeadersSchema,
	result: HubspotContactSchema,
})

export const HubspotMeetingLinkSchema = z.object({
	id: z.string(),
	slug: z.string(),
	link: z.string(),
	name: z.string(),
	type: z.string(),
	organizerUserId: z.string(),
	userIdsOfLinkMembers: z.array(z.string()),
	defaultLink: z.boolean(),
	createdAt: z.string().datetime(),
	updatedAt: z.string().datetime(),
})

export const HubspotReadMeetingLinksResponseSchema = z.object({
	headers: HeadersSchema,
	result: z.object({
		total: z.number(),
		results: z.array(HubspotMeetingLinkSchema),
		paging: z
			.object({
				next: z.object({
					after: z.string(),
					link: z.string(),
				}),
			})
			.optional(),
	}),
})

export const HubspotCreateMeetingLinkSchema = z.object({
	meetingLinkId: z.string(),
	eventId: z.string(),
})
