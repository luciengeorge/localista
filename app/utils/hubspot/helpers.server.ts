import {prisma} from '../data/db.server'
import {type HubspotWebhookEvent} from './schemas'

export function isPropertyChangeEvent(
	event: HubspotWebhookEvent,
): event is Extract<
	HubspotWebhookEvent,
	{subscriptionType: 'object.propertyChange'}
> {
	return event.subscriptionType === 'object.propertyChange'
}

export async function recoverMeetingLinks({
	organizationId,
	connectionId,
}: {
	organizationId: string
	connectionId: string
}) {
	await prisma.meetingLink.updateMany({
		where: {
			organizationId,
			connectionId: null,
		},
		data: {
			connectionId,
		},
	})
}
