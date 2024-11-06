import {AlarmClockIcon} from '@hugeicons/react'
import confetti from 'canvas-confetti'
import {isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useRef} from 'react'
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
	const ref = useRef<HTMLDivElement>(null)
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
		if (running && ref.current) {
			const rect = ref.current.getBoundingClientRect()
			confetti({
				particleCount: 200,
				origin: {
					x: (rect.left + rect.width) / window.innerWidth,
					y: (rect.top + rect.height * 4) / window.innerHeight,
				},
			})
		}
	}, [running])
	if (past) {
		return null
	}

	return (
		<div className="space-y-2">
			<div className="flex items-center gap-3" ref={ref}>
				<AlarmClockIcon className="size-6 sm:size-8 md:size-10" />
				<h3>Countdown</h3>
			</div>
			<div className="max-w-3xl overflow-hidden">
				<div className="flex items-end gap-2">
					{days.split('').map((day, index) => (
						<div key={`${day}-${index}`} className="grow">
							<AspectRatio ratio={1 / 2}>
								<div
									className="bg-accent h-full rounded-md flex items-center justify-center"
									key={`${day}-${index}`}
								>
									<span className="text-5xl sm:text-7xl md:text-mega tabular-nums">
										{day}
									</span>
								</div>
							</AspectRatio>
						</div>
					))}
					<div className="grow">
						<AspectRatio ratio={1 / 2}>
							<div className="flex items-end justify-center h-full">
								<span className="text-lg sm:text-2xl md:text-3xl">Days</span>
							</div>
						</AspectRatio>
					</div>
					{hours.split('').map((hour, index) => (
						<div className="grow" key={`${hour}-${index}`}>
							<AspectRatio ratio={1 / 2}>
								<div
									className="bg-accent h-full rounded-md grow flex items-center justify-center"
									key={`${hour}-${index}`}
								>
									<span className="text-5xl sm:text-7xl md:text-mega tabular-nums">
										{hour}
									</span>
								</div>
							</AspectRatio>
						</div>
					))}
					<div className="grow">
						<AspectRatio ratio={1 / 2}>
							<div className="flex items-end justify-center h-full">
								<span className="text-lg sm:text-2xl md:text-3xl">Hours</span>
							</div>
						</AspectRatio>
					</div>
				</div>
			</div>
		</div>
	)
}
