import {getLocalTimeZone} from '@internationalized/date'
import {countries as countriesList} from 'countries-list'
import moment from 'moment-timezone'
import eventFormStylesheetUrl from '~/assets/stylesheets/events/form.css?url'
import {getUser} from '~/utils/auth/auth.server.ts'
import {
	eventDataStorage,
	NEW_EVENT_DATA_COOKIE_KEY,
} from '~/utils/cookies/event.server.ts'
import {saveStripeAccount} from '~/utils/stripe/helpers.server.ts'
import {getClientTimezone} from '~/utils/web-http/request.server.ts'
import {getReferrerRoute} from '~/utils/web-http/web.ts'
import {type Route} from './+types/new'
import {action, EventForm} from './__event_form.tsx'

export {action}

export const links: Route.LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'New Event',
}

export const meta: Route.MetaFunction = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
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

export async function loader({request}: Route.LoaderArgs) {
	const {user, client} = await getUser(request)

	// TODO: Uncomment this when we have a way to check if the client has a Stripe account
	// const allowedToCreateEvent = await canCreateEvent(client)
	// if (!allowedToCreateEvent) {
	// 	throw await redirectWithToast('/events', {
	// 		title: 'You have no event credits',
	// 		description: 'You need to purchase event credits to create events',
	// 		status: 'error',
	// 	})
	// }

	const cookie = request.headers.get('cookie')
	const eventDataSession = await eventDataStorage.getSession(cookie)
	const formDataStringified = eventDataSession.get(
		NEW_EVENT_DATA_COOKIE_KEY,
	) as string | null
	const formDataEntries = formDataStringified
		? (Object.entries(JSON.parse(formDataStringified)) as Array<
				[string, string]
			>)
		: null

	if (client) {
		const searchParams = new URL(request.url).searchParams
		const stripeAccountId = searchParams.get('stripe_account')
		if (stripeAccountId) {
			throw await saveStripeAccount(stripeAccountId, client.id)
		}
	}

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
		user,
		formDataEntries,
		authenticated: !!user && !!client,
		localTimezone,
		countries,
		timezones,
		referrerRoute,
		clientHasStripeAccount:
			client !== null &&
			!!client.stripeAccount?.stripeId &&
			client.stripeAccount?.detailsSubmitted &&
			client.stripeAccount?.chargesEnabled,
	}
}

export default function NewEvent({loaderData}: Route.ComponentProps) {
	const {
		localTimezone,
		timezones,
		countries,
		referrerRoute,
		authenticated,
		clientHasStripeAccount,
		formDataEntries,
	} = loaderData

	let formData: FormData | null = null
	if (formDataEntries) {
		formData = new FormData()
		for (const [key, value] of formDataEntries) {
			formData.append(key, value)
		}
	}

	return (
		<div className="max-w-screen-2xl mx-auto">
			<h1>Enter your event details</h1>
			<EventForm
				localTimezone={localTimezone}
				timezones={timezones}
				countries={countries}
				referrerRoute={referrerRoute}
				clientHasStripeAccount={clientHasStripeAccount}
				authenticated={authenticated}
				formData={formData}
			/>
		</div>
	)
}
