import {formatAddress} from '@/utils/events/events'
import {type Address} from '@prisma/client'
import {createMapLink} from 'create-map-link'
import {Link} from 'react-router'
import EventAddressWidget from '../event-address-widget'

interface EventAddressProps {
	address: Pick<
		Address,
		| 'street'
		| 'street2'
		| 'city'
		| 'state'
		| 'postalCode'
		| 'country'
		| 'latitude'
		| 'longitude'
	> | null
	color?: string
	bgColor?: string
}

export function EventAddress({address, color, bgColor}: EventAddressProps) {
	const addressFormatted = address
		? formatAddress(address, {street: true})
		: null
	const cityAndCountry = address ? `${address.city}, ${address.country}` : null
	const mapLink = createMapLink('search', {
		provider: 'google',
		query:
			address?.latitude && address?.longitude
				? {
						latitude: address.latitude,
						longitude: address.longitude,
					}
				: address,
	})
	return (
		<div className="group w-fit">
			{address ? (
				<Link target="_blank" rel="noreferrer" to={mapLink}>
					<EventAddressWidget
						addressFormatted={addressFormatted}
						cityAndCountry={cityAndCountry}
						color={color}
						bgColor={bgColor}
						noAddressSet={!address}
					/>
				</Link>
			) : (
				<EventAddressWidget
					color={color}
					bgColor={bgColor}
					noAddressSet={!address}
				/>
			)}
		</div>
	)
}
