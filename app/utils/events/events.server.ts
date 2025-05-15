import {LOCALISTA} from '@/utils/misc/misc'
import {differenceInSeconds} from 'date-fns'
import {createEvent, type EventAttributes, type GeoCoordinates} from 'ics'
import {
	type Client,
	ContactCoreField,
	type Event,
	type EventCheckIn,
	FieldType,
	type Prisma,
	type PrismaClient,
	type StripeAccount,
	ViewFieldType,
} from '~/prisma/client'
import {type DefaultArgs} from '~/prisma/client/runtime/library'
import {prisma} from '../data/db.server'
import {calculateMedianTimeSpent} from '../date-time/date-time'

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

export function getIsPaidEvent(
	event: Pick<Event, 'ticketPriceCents'>,
	client: {
		stripeAccount: Pick<
			StripeAccount,
			'stripeId' | 'chargesEnabled' | 'detailsSubmitted'
		> | null
	},
) {
	return Boolean(
		event.ticketPriceCents &&
			event.ticketPriceCents > 0 &&
			client.stripeAccount?.stripeId &&
			client.stripeAccount.chargesEnabled &&
			client.stripeAccount.detailsSubmitted,
	)
}

export async function canCreateEvent(client: Pick<Client, 'id' | 'slug'>) {
	if (client.slug === LOCALISTA) {
		return true
	}

	const activeSubscription = await prisma.subscription.findFirst({
		where: {
			clientId: client.id,
			status: 'active',
			endDate: {gt: new Date()},
		},
	})
	return Boolean(activeSubscription)
}

export async function createRegistrationForm(
	tx: Omit<
		PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>,
		'$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
	>,
	eventId: string,
) {
	const form = await tx.registrationForm.create({
		data: {
			eventId: eventId,
			isInitial: true,
		},
	})

	const step = await tx.formStep.create({
		data: {
			formId: form.id,
			title: 'Are you going?',
			number: 1,
		},
	})

	const formFields: {
		stepId: string
		order: number
		type: FieldType
		name: string
		label: string
		required?: boolean
		labelHidden?: boolean
		data?: string
		placeholder?: string
		base?: boolean
	}[] = [
		{
			stepId: step.id,
			order: 1,
			type: FieldType.CONTACT,
			name: 'email',
			label: 'Email',
			base: true,
		},
		{
			stepId: step.id,
			order: 2,
			type: FieldType.CONTACT,
			name: 'firstName',
			label: 'First Name',
			base: true,
		},
		{
			stepId: step.id,
			order: 3,
			type: FieldType.CONTACT,
			name: 'lastName',
			label: 'Last Name',
			base: true,
		},
		{
			stepId: step.id,
			order: 4,
			type: FieldType.RSVP,
			name: 'rsvp',
			label: 'RSVP',
			base: true,
		},
	]

	for (const field of formFields) {
		await tx.formField.create({data: field})
	}
}

export async function createMiniGuestForm(
	tx: Omit<
		PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>,
		'$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
	>,
	eventId: string,
) {
	const form = await tx.miniGuestForm.create({
		data: {
			eventId,
			title: 'Event Form',
		},
	})

	for (const coreType of [ContactCoreField.EMAIL, ContactCoreField.PHONE]) {
		await tx.miniGuestFormField.create({
			data: {
				formId: form.id,
				fieldType: ViewFieldType.CORE,
				coreField: coreType,
			},
		})
	}
}
