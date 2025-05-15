import {EventType, type Address} from '~/prisma/client'

export const MAX_FILE_SIZE = 1024 * 1024 * 5 // 5MB
export const DATE_FORMAT = "yyyy-MM-dd'T'HH:mm"

export function formatAddress(
	address: Pick<
		Address,
		'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
	>,
	opts: {
		street?: boolean
		street2?: boolean
		city?: boolean
		state?: boolean
		postalCode?: boolean
		country?: boolean
	} = {
		street: true,
		street2: true,
		city: true,
		state: true,
		postalCode: true,
		country: true,
	},
) {
	const {street, street2, city, state, postalCode, country} = address

	const addressParts = []

	if (street && opts.street) addressParts.push(street)
	if (street2 && opts.street2 && !street?.includes(street2))
		addressParts.push(street2)
	if (city && opts.city) addressParts.push(city)
	if (state && opts.state) addressParts.push(state)
	if (postalCode && opts.postalCode) addressParts.push(postalCode)
	if (country && opts.country) addressParts.push(country)

	return addressParts.join(', ')
}

export function getSemanticEventTypeName(type: EventType) {
	switch (type) {
		case EventType.OWNED:
			return 'Owned'
		case EventType.THIRD_PARTY:
			return 'Third Party'
		default:
			return ''
	}
}

export function getEventPublicUrl({
	eventId,
	clientSlug,
	externalUrl,
	token,
	includeSessionId = false,
	searchParams = new URLSearchParams(),
}: {
	eventId: string
	clientSlug: string
	externalUrl: string | null
	token?: string
	includeSessionId?: boolean
	searchParams?: URLSearchParams
}) {
	if (externalUrl) {
		return externalUrl
	}

	const domain =
		process.env.NODE_ENV === 'production'
			? `https://${clientSlug}.localista.ai/events/p/${eventId}`
			: `http://localhost:3000/events/p/${eventId}`

	if (token) {
		searchParams.set('token', token)
	}

	return [
		includeSessionId ? `${domain}?session_id={CHECKOUT_SESSION_ID}` : domain,
		searchParams?.toString(),
	]
		.filter(Boolean)
		.join(includeSessionId ? '&' : '?')
}
