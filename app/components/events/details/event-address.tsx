import {PinLocation03Icon, SquareArrowUpRightIcon} from '@hugeicons/react'
import {type Address} from '@prisma/client'
import {createMapLink} from 'create-map-link'
import {Link} from 'react-router'
import {formatAddress} from '~/utils/events/events'
import {lightenHexColor, shiftHexColor} from '~/utils/misc/colors'
import {cn} from '~/utils/misc/misc'
import {buttonVariants} from '../../ui/button'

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
				<Link
					target="_blank"
					rel="noreferrer"
					className={cn(
						buttonVariants({variant: 'ghost'}),
						'w-max flex-1 md:flex-none h-auto flex items-center gap-3 px-0',
						{'hover:bg-transparent hover:opacity-85': bgColor},
					)}
					to={mapLink}
				>
					<div
						className="flex items-center justify-center size-11 shrink-0 bg-accent border border-primary rounded-lg"
						style={{
							backgroundColor: bgColor ? shiftHexColor(bgColor, 10) : '',
							borderColor: bgColor ? shiftHexColor(bgColor, 30) : '',
						}}
						suppressHydrationWarning
					>
						<PinLocation03Icon
							className="size-5 text-primary"
							variant="solid"
							style={{color: color ?? ''}}
							suppressHydrationWarning
						/>
					</div>
					<div className="flex flex-col">
						<div className="flex items-center gap-3">
							<span
								className="font-semibold text-base"
								style={{color: color ?? ''}}
								suppressHydrationWarning
							>
								{addressFormatted}
							</span>
						</div>
						<span
							className="font-semibold text-sm text-muted-foreground"
							style={{color: color ? lightenHexColor(color, 30) : ''}}
							suppressHydrationWarning
						>
							{cityAndCountry}{' '}
							<SquareArrowUpRightIcon
								className="size-4 inline-block"
								style={{color: color ? lightenHexColor(color, 30) : ''}}
								suppressHydrationWarning
							/>
						</span>
					</div>
				</Link>
			) : (
				<p className="italic">No address provided</p>
			)}
		</div>
	)
}
