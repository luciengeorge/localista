import {type HubspotWebhookEvent} from './schemas'

export function isPropertyChangeEvent(
	event: HubspotWebhookEvent,
): event is Extract<
	HubspotWebhookEvent,
	{subscriptionType: 'object.propertyChange'}
> {
	return event.subscriptionType === 'object.propertyChange'
}
