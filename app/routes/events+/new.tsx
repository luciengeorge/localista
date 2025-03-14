import {getLocalTimeZone} from '@internationalized/date'
import {
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {countries as countriesList} from 'countries-list'
import moment from 'moment-timezone'
import eventFormStylesheetUrl from '~/assets/stylesheets/events/form.css?url'
import {H1} from '~/components/ui/heading.tsx'
import {requireUser} from '~/utils/auth/auth.server.ts'
import {getClientTimezone} from '~/utils/web-http/request.server.ts'
import {getReferrerRoute} from '~/utils/web-http/web.ts'
import {EventForm, action} from './__event_form.tsx'

export {action}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'New Event',
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'New Event | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'New Event | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/new`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	const response = await getClientTimezone(request)
	const localTimezone = response?.time_zone.id || getLocalTimeZone()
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

	return {
		localTimezone,
		countries,
		timezones,
		referrerRoute,
	}
}

export default function NewEvent() {
	const {localTimezone, timezones, countries, referrerRoute} =
		useLoaderData<typeof loader>()
	return (
		<div className="max-w-screen-2xl mx-auto">
			<H1>Enter your event details</H1>
			<EventForm
				localTimezone={localTimezone}
				timezones={timezones}
				countries={countries}
				referrerRoute={referrerRoute}
			/>
		</div>
	)
}
