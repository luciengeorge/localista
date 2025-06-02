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
				'w-max flex-1 md:flex-none h-auto flex items-center gap-3 px-0',
				{'hover:bg-transparent hover:opacity-85': bgColor},
			)}
		>
			<div
				className="flex items-center justify-center size-11 shrink-0 bg-accent border border-primary rounded-lg"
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
						className="font-semibold text-base !text-muted-foreground"
						style={{color: color ?? ''}}
						suppressHydrationWarning
					>
						No address set
					</span>
				) : (
					<>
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
					</>
				)}
			</div>
		</div>
	)
}
