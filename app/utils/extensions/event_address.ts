import {type EventAddress} from '@prisma/client'

export function formatAddress(
	address: Pick<
		EventAddress,
		'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
	>,
) {
	const {street, street2, city, state, postalCode, country} = address

	const addressParts = []

	if (street) addressParts.push(street)
	if (street2) addressParts.push(street2)
	if (city) addressParts.push(city)
	if (state) addressParts.push(state)
	if (postalCode) addressParts.push(postalCode)
	if (country) addressParts.push(country)

	return addressParts.join(', ')
}
