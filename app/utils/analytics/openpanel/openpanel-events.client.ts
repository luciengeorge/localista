import {op} from './openpanel.client'

export enum EventEventName {
	click = 'click',
	leave = 'leave',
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
