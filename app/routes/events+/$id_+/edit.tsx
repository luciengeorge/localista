import {invariantResponse} from '@epic-web/invariant'
import {getLocalTimeZone} from '@internationalized/date'
import {unstable_data as data, type LinksFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {countries as countriesList} from 'countries-list'
import {add, startOfHour, sub} from 'date-fns'
import moment from 'moment-timezone'
import eventFormStylesheetUrl from '~/assets/stylesheets/events/form.css?url'
import {EventForm, action} from '~/routes/events+/__event_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {getReferrerRoute} from '~/utils/misc.tsx'

import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {H1} from '~/components/h1'

export {action}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export const loader = defineLoader(async ({request, params}) => {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	await requireUser(request)
	const event = await prisma.event.findUnique({
		where: {id: id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
		},
		include: {
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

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

	const referrerRoute = getReferrerRoute(request).includes('/edit')
		? `/events/${event.id}`
		: getReferrerRoute(request)

	return data({
		event,
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey: process.env.PLACEKIT_API_KEY,
		countries,
		referrerRoute,
	})
})

export default function EditEvent() {
	const {
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey,
		event,
		countries,
		referrerRoute,
	} = useLoaderData<typeof loader>()

	return (
		<>
			<H1 className="mb-10">Edit your event details</H1>
			<EventForm
				event={event}
				localTimezone={localTimezone}
				currentDate={currentDate}
				dateInOneHour={dateInOneHour}
				timezones={timezones}
				placeKitApiKey={placeKitApiKey}
				countries={countries}
				referrerRoute={referrerRoute}
			/>
		</>
	)
}
