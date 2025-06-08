import {lightenHexColor, shiftHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {SquareArrowUpRightIcon} from '@hugeicons/react'
import LocationPinIcon from '../icons/location-pin-icon'
import {buttonVariants} from '../ui/button'

interface EventAddressWidgetProps {
	addressFormatted?: string | null
	cityAndCountry?: string | null
	color?: string
	bgColor?: string
	noAddressSet?: boolean
}

export default function EventAddressWidget({
	addressFormatted,
	cityAndCountry,
	color,
	bgColor,
	noAddressSet = false,
}: EventAddressWidgetProps) {
	return (
		<div
			className={cn(
				buttonVariants({variant: 'ghost'}),
				'flex h-auto w-max flex-1 items-center gap-3 px-0 md:flex-none',
				{'hover:bg-transparent hover:opacity-85': bgColor},
			)}
		>
			<div
				className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-primary bg-accent"
				style={{
					backgroundColor: bgColor ? shiftHexColor(bgColor, 10) : '',
					borderColor: bgColor ? shiftHexColor(bgColor, 30) : '',
				}}
				suppressHydrationWarning
			>
				<LocationPinIcon
					className="size-5 text-primary"
					style={{color: color ?? ''}}
					suppressHydrationWarning
				/>
			</div>
			<div className="flex flex-col">
				{noAddressSet ? (
					<span
						className="text-base font-semibold !text-muted-foreground"
						style={{color: color ?? ''}}
						suppressHydrationWarning
					>
						No address set
					</span>
				) : (
					<>
						<div className="flex items-center gap-3">
							<span
								className="text-base font-semibold"
								style={{color: color ?? ''}}
								suppressHydrationWarning
							>
								{addressFormatted}
							</span>
						</div>
						<span
							className="text-sm font-semibold text-muted-foreground"
							style={{color: color ? lightenHexColor(color, 30) : ''}}
							suppressHydrationWarning
						>
							{cityAndCountry}{' '}
							<SquareArrowUpRightIcon
								className="inline-block size-4"
								style={{color: color ? lightenHexColor(color, 30) : ''}}
								suppressHydrationWarning
							/>
						</span>
					</>
				)}
			</div>
		</div>
	)
}
