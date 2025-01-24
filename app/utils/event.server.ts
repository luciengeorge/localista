import {type EventCheckIn} from '@prisma/client'
import {differenceInSeconds} from 'date-fns'
import {createEvent, type EventAttributes, type GeoCoordinates} from 'ics'
import {secondsToDhm} from './misc'

function formatDate(date: Date) {
	return date
		.toISOString()
		.replace(/[-:.]/g, '')
		.replace(/\d{3}Z$/, 'Z')
}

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

export function calculateMedianTimeSpent(
	guests: {
		eventCheckIns: Pick<EventCheckIn, 'checkedInAt' | 'checkedOutAt'>[]
	}[],
) {
	const timeSpentArray = guests
		.flatMap(guest =>
			guest.eventCheckIns
				.filter(checkin => checkin.checkedOutAt !== null)
				.map(checkin => {
					const checkIn = new Date(checkin.checkedInAt)
					const checkOut = new Date(checkin.checkedOutAt!)
					return differenceInSeconds(checkOut, checkIn)
				}),
		)
		.sort((a, b) => a - b)

	if (timeSpentArray.length === 0) return 0

	const mid = Math.floor(timeSpentArray.length / 2)
	return secondsToDhm(
		timeSpentArray.length % 2 !== 0
			? timeSpentArray[mid]
			: (timeSpentArray[mid - 1] + timeSpentArray[mid]) / 2,
	)
}
