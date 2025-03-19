import {type EventCheckIn} from '@prisma/client'
import {differenceInSeconds} from 'date-fns'
import {createEvent, type EventAttributes, type GeoCoordinates} from 'ics'
import {calculateMedianTimeSpent} from '../date-time/date-time'

export const REMINDER_LIVE_EVENT_ID = 'cm7jd2drs0051phiuqqyhh5u1'
export const GDI_LIVE_EVENT_ID = 'cm6z4b69m002rn2is7rvn1tsm'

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

export function calculateMedianTimeSpentAtEvent(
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

	return calculateMedianTimeSpent(timeSpentArray)
}
