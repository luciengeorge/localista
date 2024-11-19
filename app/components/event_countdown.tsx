import {AlarmClockIcon} from '@hugeicons/react'
import confetti from 'canvas-confetti'
import {isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect} from 'react'
import {AspectRatio} from './ui/aspect-ratio'

export function EventCountdown({
	timezone,
	startDate,
	endDate,
}: {
	timezone: string
	startDate: Date
	endDate: Date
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
		<div className="space-y-2">
			<div className="max-w-3xl overflow-hidden">
				<div className="grid grid-cols-2 gap-8 relative">
					<AlarmClockIcon className="size-6 sm:size-8 md:size-10 absolute top-3 left-3 z-30" />
					<div className="grid grid-cols-2 gap-2">
						{days.split('').map((day, index) => (
							<div key={`${day}-${index}`} className="col-span-1">
								<AspectRatio ratio={1 / 2}>
									<div
										className="bg-secondary-100 h-full rounded-md flex items-center justify-center"
										key={`${day}-${index}`}
									>
										<span className="text-5xl sm:text-7xl md:text-mega tabular-nums">
											{day}
										</span>
									</div>
								</AspectRatio>
							</div>
						))}
						<div className="col-span-2">
							<div className="flex items-center justify-center h-full">
								<span className="text-lg sm:text-2xl md:text-3xl font-heading uppercase">
									Days
								</span>
							</div>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-2">
						{hours.split('').map((hour, index) => (
							<div key={`${hour}-${index}`} className="col-span-1">
								<AspectRatio ratio={1 / 2}>
									<div
										className="bg-secondary-100 h-full rounded-md flex items-center justify-center"
										key={`${hour}-${index}`}
									>
										<span className="text-5xl sm:text-7xl md:text-mega tabular-nums">
											{hour}
										</span>
									</div>
								</AspectRatio>
							</div>
						))}
						<div className="col-span-2">
							<div className="flex items-center justify-center h-full">
								<span className="text-lg sm:text-2xl md:text-3xl font-heading uppercase">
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
