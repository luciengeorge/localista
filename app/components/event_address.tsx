import {PinLocation03Icon, SquareArrowUpRightIcon} from '@hugeicons/react'
import {type Address} from '@prisma/client'
import {Link} from '@remix-run/react'
import {createMapLink} from 'create-map-link'
import {formatAddress} from '~/utils/event_address'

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
}

export function EventAddress({address}: EventAddressProps) {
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
				<Link
					target="_blank"
					className="text-foreground group-hover:text-primary flex items-center gap-3"
					to={mapLink}
				>
					<div className="flex items-center justify-center size-11 shrink-0 bg-accent border border-primary rounded-lg">
						<PinLocation03Icon
							className="size-5 text-primary"
							variant="solid"
						/>
					</div>
					<div className="flex flex-col">
						<div className="flex items-center gap-3">
							<span className="font-semibold text-base">
								{addressFormatted}
							</span>
						</div>
						<span className="font-semibold text-sm text-muted-foreground">
							{cityAndCountry}{' '}
							<SquareArrowUpRightIcon className="size-5 inline-block" />
						</span>
					</div>
				</Link>
			) : (
				<p className="italic">No address provided</p>
			)}
		</div>
	)
}
