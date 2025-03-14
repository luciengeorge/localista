import {type z} from 'zod'
import {sendAppsignalError} from '../analytics/appsignal.server'
import {unified} from '../providers/unified.server'
import {
	HUBSPOT_CONTACT_OBJECT_TYPE_ID,
	HubspotReadContactResponseSchema,
	HubspotReadMeetingLinksResponseSchema,
	HubspotReadMeetingResponseSchema,
	HubspotReadOwnerResponseSchema,
} from './schemas'

/**
 * HubspotClient for interacting with the HubSpot API via Unified's passthrough API
 */
export class HubspotClient {
	private connectionId: string

	/**
	 * Create a new HubspotClient
	 * @param connectionId - The Unified connection ID for HubSpot
	 * @param apiKey - Optional API key for Unified (if not provided in the environment)
	 */
	constructor(connectionId: string) {
		this.connectionId = connectionId
	}

	/**
	 * Get a meeting by ID with specified properties
	 * @param meetingId - The HubSpot meeting ID
	 * @returns The meeting data with the requested properties
	 */
	async getMeeting(
		meetingId: number,
	): Promise<
		z.infer<typeof HubspotReadMeetingResponseSchema>['result'] | null
	> {
		try {
			const properties = [
				'hs_timestamp',
				'hubspot_owner_id',
				'hs_meeting_end_time',
				'hs_meeting_body',
				'hs_meeting_location',
				'hs_meeting_location_type',
				'hs_meeting_start_time',
				'hs_meeting_title',
				'has_attendee_owner_ids',
				'hs_meeting_outcome',
				'hs_meeting_created_from_link_id',
				'hs_timezone',
			]
			const queryParams = new URLSearchParams()
			properties.forEach(prop => queryParams.append('properties', prop))
			queryParams.append('archived', 'false')
			queryParams.append('associations', HUBSPOT_CONTACT_OBJECT_TYPE_ID)

			const path = `/crm/v3/objects/meetings/${meetingId}?${queryParams.toString()}`
			const response = await unified.passthrough.listPassthroughs({
				connectionId: this.connectionId,
				path,
			})

			if (!response) {
				throw new Error(`No response received for meeting ${meetingId}`)
			}

			const data = HubspotReadMeetingResponseSchema.parse(response)
			return data.result
		} catch (error) {
			console.error('getMeeting', error)
			sendAppsignalError(error, {
				message: 'HubspotClient.getMeeting() sdk error',
				category: 'unified.to/meetings#read',
				taskId: 'handle-hubspot-webhook',
				payload: {meetingId, connectionId: this.connectionId},
			})
			return null
		}
	}

	/**
	 * Get an owner by ID
	 * @param ownerId - The HubSpot owner ID
	 * @returns The owner data
	 */
	async getOwner(ownerId: string) {
		try {
			const path = `/crm/v3/owners/${ownerId}`
			const response = await unified.passthrough.listPassthroughs({
				connectionId: this.connectionId,
				path,
			})

			if (!response) {
				throw new Error(`No response received for owner ${ownerId}`)
			}
			const data = HubspotReadOwnerResponseSchema.parse(response)
			return data.result
		} catch (error) {
			console.error('getOwner', error)
			sendAppsignalError(error, {
				message: 'HubspotClient.getOwner() sdk error',
				category: 'unified.to/owners#read',
				taskId: 'handle-hubspot-webhook',
				payload: {ownerId, connectionId: this.connectionId},
			})
			return null
		}
	}

	/**
	 * Get a contact by ID
	 * @param contactId - The HubSpot contact ID
	 * @returns The contact data
	 */
	async getContact(contactId: string) {
		try {
			const path = `/crm/v3/objects/contacts/${contactId}`
			const response = await unified.passthrough.listPassthroughs({
				connectionId: this.connectionId,
				path,
			})

			if (!response) {
				throw new Error(`No response received for contact ${contactId}`)
			}
			const data = HubspotReadContactResponseSchema.parse(response)
			return data.result
		} catch (error) {
			console.error('getContact', error)
			sendAppsignalError(error, {
				message: 'HubspotClient.getContact() sdk error',
				category: 'unified.to/contacts#read',
				taskId: 'handle-hubspot-webhook',
				payload: {contactId, connectionId: this.connectionId},
			})
			return null
		}
	}

	/**
	 * Get all meeting links
	 * @returns The meeting links
	 */
	async getMeetingLinks(
		{
			after,
			meetings,
		}: {
			after: string | null
			meetings: z.infer<
				typeof HubspotReadMeetingLinksResponseSchema
			>['result']['results']
		} = {after: null, meetings: []},
	): Promise<
		z.infer<typeof HubspotReadMeetingLinksResponseSchema>['result']['results']
	> {
		try {
			const searchParams = new URLSearchParams()
			if (after) {
				searchParams.append('after', after)
			}
			const path = `/scheduler/v3/meetings/meeting-links?${searchParams.toString()}`
			const response = await unified.passthrough.listPassthroughs({
				connectionId: this.connectionId,
				path,
			})

			if (!response) {
				throw new Error('No response received for meeting links')
			}

			const data = HubspotReadMeetingLinksResponseSchema.parse(response)
			if (data.result.paging?.next?.after) {
				return await this.getMeetingLinks({
					after: data.result.paging.next.after,
					meetings: [...meetings, ...data.result.results],
				})
			}
			return [...meetings, ...data.result.results]
		} catch (error) {
			console.error('getMeetingLinks', error)
			sendAppsignalError(error, {
				message: 'HubspotClient.getMeetingLinks() sdk error',
				category: 'unified.to/meeting-links#read',
				payload: {connectionId: this.connectionId},
			})
			throw error
		}
	}
}
