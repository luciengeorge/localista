import {getLocalTimeZone} from '@internationalized/date'
import {
	unstable_data as data,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {countries as countriesList} from 'countries-list'
import moment from 'moment-timezone'
import eventFormStylesheetUrl from '~/assets/stylesheets/events/form.css?url'
import {requireUser} from '~/utils/auth.server.ts'
import {getReferrerRoute} from '~/utils/misc.tsx'
import {EventForm, action} from './__event_form.tsx'

import {H1} from '~/components/h1.tsx'

export {action}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	const localTimezone = getLocalTimeZone()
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

	const referrerRoute = getReferrerRoute(request).includes('/new')
		? '/events'
		: getReferrerRoute(request)

	return data({
		localTimezone,
		countries,
		timezones,
		referrerRoute,
	})
}

export default function NewEvent() {
	const {localTimezone, timezones, countries, referrerRoute} =
		useLoaderData<typeof loader>()
	return (
		<>
			<H1 className="mb-10">Enter your event details</H1>
			<EventForm
				localTimezone={localTimezone}
				timezones={timezones}
				countries={countries}
				referrerRoute={referrerRoute}
			/>
		</>
	)
}
