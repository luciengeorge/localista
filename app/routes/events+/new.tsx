import {getLocalTimeZone} from '@internationalized/date'
import {
	json,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {countries as countriesList} from 'countries-list'
import {add, startOfHour, sub} from 'date-fns'
import moment from 'moment-timezone'
import eventFormStylesheetUrl from '~/assets/stylesheets/events/form.css?url'
import {requireUser} from '~/utils/auth.server.ts'
import {getReferrerRoute} from '~/utils/misc.tsx'
import {EventForm, action} from './__event_form.tsx'

export {action}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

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

	const referrerRoute = getReferrerRoute(request)

	return json({
		localTimezone,
		countries,
		currentDate,
		dateInOneHour,
		timezones,
		referrerRoute,
		placeKitApiKey: process.env.PLACEKIT_API_KEY,
	})
}

export default function NewEvent() {
	const {
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey,
		countries,
		referrerRoute,
	} = useLoaderData<typeof loader>()
	return (
		<>
			<h2 className="heading mb-4">Enter your event details</h2>
			<EventForm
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
