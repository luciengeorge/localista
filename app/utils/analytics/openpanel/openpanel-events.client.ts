import {op} from './openpanel.client'

export function logEventPageClick({
	eventId,
	options,
}: {
	eventId: string
	options?: {[key: string]: any}
}) {
	const eventName = 'click'
	if (/[a-z]+(_[a-z]+)*/.test(eventName) === false)
		throw new Error('Event name must be in snake_case')
	op.track(`${eventId}_${eventName}`, options)
}

export function logEventPageLeave({
	eventId,
	options,
}: {
	eventId: string
	options?: {[key: string]: any}
}) {
	const eventName = 'leave'
	if (/[a-z]+(_[a-z]+)*/.test(eventName) === false)
		throw new Error('Event name must be in snake_case')
	op.track(`${eventId}_${eventName}`, options)
}
