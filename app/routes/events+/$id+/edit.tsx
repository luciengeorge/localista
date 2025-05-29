import eventFormStylesheetUrl from '@/assets/stylesheets/events/form.css?url'
import {requireUser} from '@/util~/app/components/events/form
import {prisma} from '@/utils/data/db.server'
import {saveStripeAccount} from '@/utils/stripe/helpers.server'
import {getClientTimezone} from '@/utils/web-http/request.server'
import {getReferrerRoute} from '@/utils/web-http/web'
import {invariantResponse} from '@epic-web/invariant'
import {getLocalTimeZone} from '@internationalized/date'
import {countries as countriesList} from 'countries-list'
import {convert} from 'html-to-text'
import moment from 'moment-timezone'
import {EventForm, action} from '~/app/components/events/__event_form'
import {type Route} from './+types/edit'

export {action}

export const links: Route.LinksFunction = () => {
	return [{rel: 'stylesheet', href: eventFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'edit',
}

export const meta: Route.MetaFunction = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url', 'description', 'og:description'].includes(
					meta.name as string,
				),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? 'Edit ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Edit ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'description',
			property: 'description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/edit`,
		},
	]
}

export async function loader({request, params}: Route.LoaderArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	const searchParams = new URL(request.url).searchParams
	const stripeAccountId = searchParams.get('stripe_account')
	if (stripeAccountId) {
		throw await saveStripeAccount(stripeAccountId, client.id, id)
	}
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
					id: true,
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
					placeId: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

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

	const referrerRoute = getReferrerRoute(request).includes('/edit')
		? `/events/${event.id}`
		: getReferrerRoute(request)

	return {
		event,
		localTimezone,
		timezones,
		countries,
		referrerRoute,
		googleMapsAPIKey: process.env.GOOGLE_MAPS_API_KEY,
		client,
		clientHasStripeAccount:
			!!client.stripeAccount?.stripeId &&
			client.stripeAccount?.detailsSubmitted &&
			client.stripeAccount?.chargesEnabled,
	}
}

export default function EditEvent({loaderData}: Route.ComponentProps) {
	const {
		localTimezone,
		timezones,
		event,
		countries,
		referrerRoute,
		clientHasStripeAccount,
		googleMapsAPIKey,
		client,
	} = loaderData

	return (
		<div className="max-w-screen-xl mx-auto">
			<EventForm
				event={event}
				localTimezone={localTimezone}
				timezones={timezones}
				countries={countries}
				referrerRoute={referrerRoute}
				clientHasStripeAccount={clientHasStripeAccount}
				googleMapsAPIKey={googleMapsAPIKey}
				client={client}
			/>
		</div>
	)
}
