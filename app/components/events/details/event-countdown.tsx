import {getContrastingColor, shiftHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import confetti from 'canvas-confetti'
import {isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect} from 'react'
import {AspectRatio} from '../../ui/aspect-ratio'

export function EventCountdown({
	timezone,
	startDate,
	endDate,
	bgColor,
	textColor,
	className,
}: {
	timezone: string
	startDate: Date
	endDate: Date
	bgColor?: string
	textColor?: string
	className?: string
}) {
	const now = toZonedTime(new Date(), timezone)
	const running = isAfter(now, startDate) && isBefore(now, endDate)
	const past = isAfter(now, endDate)
	const countdown = startDate.getTime() - now.getTime()
	const days = Math.max(0, Math.floor(countdown / (1000 * 60 * 60 * 24)))
		.toString()
		.padStart(2, '0')
	const hours = Math.max(
		0,
		Math.floor((countdown % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
	)
		.toString()
		.padStart(2, '0')

	useEffect(() => {
		if (running) {
			confetti({
				particleCount: 200,
				origin: {
					x: 0.5,
					y: 0.25,
				},
				spread: 90,
			})
		}
	}, [running])
	if (past) {
		return null
	}

	return (
		<div className={cn('w-full space-y-2', className)}>
			<div className="mx-auto max-w-3xl overflow-hidden">
				<div className="relative grid grid-cols-2 gap-8">
					<div className="grid grid-cols-2 gap-x-2 gap-y-1">
						{days.split('').map((day, index) => (
							<div key={`${day}-${index}`} className="col-span-1">
								<AspectRatio ratio={1 / 1.35}>
									<div
										className="flex h-full items-center justify-center rounded-md bg-secondary-100"
										key={`${day}-${index}`}
										style={{
											backgroundColor: bgColor ? shiftHexColor(bgColor) : '',
										}}
										suppressHydrationWarning
									>
										<span
											className="text-5xl tabular-nums sm:text-7xl md:text-mega"
											style={{
												color: textColor
													? textColor
													: bgColor
														? getContrastingColor(bgColor)
														: '',
											}}
											suppressHydrationWarning
										>
											{day}
										</span>
									</div>
								</AspectRatio>
							</div>
						))}
						<div className="col-span-2">
							<div className="flex h-full items-center justify-center">
								<span
									className="font-heading text-lg uppercase sm:text-2xl md:text-3xl"
									style={{
										color: textColor
											? textColor
											: bgColor
												? getContrastingColor(bgColor)
												: '',
									}}
									suppressHydrationWarning
								>
									Days
								</span>
							</div>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-x-2 gap-y-1">
						{hours.split('').map((hour, index) => (
							<div key={`${hour}-${index}`} className="col-span-1">
								<AspectRatio ratio={1 / 1.35}>
									<div
										className="flex h-full items-center justify-center rounded-md bg-secondary-100"
										key={`${hour}-${index}`}
										style={{
											backgroundColor: bgColor ? shiftHexColor(bgColor) : '',
										}}
										suppressHydrationWarning
									>
										<span
											className="text-5xl tabular-nums sm:text-7xl md:text-mega"
											style={{
												color: textColor
													? textColor
													: bgColor
														? getContrastingColor(bgColor)
														: '',
											}}
											suppressHydrationWarning
										>
											{hour}
										</span>
									</div>
								</AspectRatio>
							</div>
						))}
						<div className="col-span-2">
							<div className="flex h-full items-center justify-center">
								<span
									className="font-heading text-lg uppercase sm:text-2xl md:text-3xl"
									style={{
										color: textColor
											? textColor
											: bgColor
												? getContrastingColor(bgColor)
												: '',
									}}
									suppressHydrationWarning
								>
									Hours
								</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}
