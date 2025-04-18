import {op} from './openpanel.client'

export enum EventEventName {
	register_click = 'register_click',
	update_rsvp_click = 'update_rsvp_click',
	register_submit_click = 'register_submit_click',
	register_abandoned = 'register_abandoned',
}

export async function logEventEvent(
	{
		eventId,
		eventName,
	}: {
		eventId: string
		eventName: keyof typeof EventEventName
	},
	params?: {[key: string]: any},
) {
	try {
		await op.track(`${eventId}_${eventName}`, params)
	} catch (err) {
		console.error('Error sending event:', err)
	}
}
