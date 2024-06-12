import {invariantResponse} from '@epic-web/invariant'
import {getLocalTimeZone} from '@internationalized/date'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {countries as countriesList} from 'countries-list'
import {add, startOfHour, sub} from 'date-fns'
import moment from 'moment-timezone'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {EventForm, action} from './__event_form.tsx'

export {action}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	await requireUser(request)
	await requireClient(request)
	const event = await prisma.event.findUnique({
		where: {id: id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
		},
		include: {
			questions: {
				select: {
					id: true,
					question: true,
					required: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const address = await prisma.address.findUnique({
		where: {addressableId: event.id, addressableType: Event.name},
		select: {
			street: true,
			street2: true,
			city: true,
			state: true,
			postalCode: true,
			country: true,
		},
	})

	const localTimezone = getLocalTimeZone()
	const now = new Date()
	const currentDate = startOfHour(
		add(
			sub(now, {
				minutes: now.getTimezoneOffset(),
			}),
			{
				hours: 1,
			},
		),
	)
	const dateInOneHour = add(currentDate, {hours: 1})
	const timezones = moment.tz.names().map(timezone => ({
		id: timezone,
		value: timezone,
		name: timezone,
	}))
	const countries = Object.entries(countriesList)
		.map(([key, value]) => ({
			id: key,
			value: value.name,
			name: value.name,
		}))
		.sort((a, b) => (a.name > b.name ? 1 : -1))

	return json({
		event: {
			...event,
			address,
		},
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey: process.env.PLACEKIT_API_KEY,
		countries,
	})
}

export default function EditEvent() {
	const {
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey,
		event,
		countries,
	} = useLoaderData<typeof loader>()

	return (
		<>
			<h2 className="heading mb-4">Edit your event details</h2>
			<EventForm
				event={event}
				localTimezone={localTimezone}
				currentDate={currentDate}
				dateInOneHour={dateInOneHour}
				timezones={timezones}
				placeKitApiKey={placeKitApiKey}
				countries={countries}
			/>
		</>
	)
}
