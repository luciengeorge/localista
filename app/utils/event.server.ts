import {createEvent, type EventAttributes, type GeoCoordinates} from 'ics'

export async function createCalendarEvent({
	id,
	title,
	description,
	location,
	startTime,
	endTime,
	organizer,
	geo,
	status,
}: {
	id: string
	title: string
	description: string
	location: string
	startTime: Date
	endTime: Date
	organizer: {name: string; email: string}
	geo?: GeoCoordinates
	status: 'CONFIRMED' | 'CANCELLED' | 'TENTATIVE'
}) {
	const event: EventAttributes = {
		start: formatDate(startTime),
		startInputType: 'utc',
		startOutputType: 'utc',
		end: formatDate(endTime),
		endInputType: 'utc',
		endOutputType: 'utc',
		uid: id,
		busyStatus: 'BUSY',
		method: 'REQUEST',
		title,
		description,
		location,
		organizer,
		status,
		geo,
	}

	return new Promise<string>((resolve, reject) => {
		createEvent(event, (error, value) => {
			if (error) {
				reject(error)
			}
			const base64Content = Buffer.from(value).toString('base64')
			resolve(base64Content)
		})
	})
}

function formatDate(date: Date) {
	return date
		.toISOString()
		.replace(/[-:.]/g, '')
		.replace(/\d{3}Z$/, 'Z')
}
