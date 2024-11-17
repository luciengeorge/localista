import confetti from 'canvas-confetti'
import {isAfter, isBefore} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useState} from 'react'

type TimeLeft = {
	days: number
	hours: number
	minutes: number
	seconds: number
}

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
	const [timeLeft, setTimeLeft] = useState<TimeLeft>({
		days: 0,
		hours: 0,
		minutes: 0,
		seconds: 0,
	})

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

	useEffect(() => {
		const timer = setInterval(() => {
			const now = new Date()
			const difference = startDate.getTime() - now.getTime()

			if (difference > 0) {
				const days = Math.floor(difference / (1000 * 60 * 60 * 24))
				const hours = Math.floor(
					(difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
				)
				const minutes = Math.floor(
					(difference % (1000 * 60 * 60)) / (1000 * 60),
				)
				const seconds = Math.floor((difference % (1000 * 60)) / 1000)

				setTimeLeft({days, hours, minutes, seconds})
			} else {
				setTimeLeft({days: 0, hours: 0, minutes: 0, seconds: 0})
			}
		}, 1000)

		return () => clearInterval(timer)
	}, [startDate])

	if (past) {
		return null
	}

	return (
		<div className="space-y-2">
			<div className="grid grid-cols-4 gap-1 lg:gap-4 text-center w-max">
				<div className="w-max">
					<div className="text-sm text-muted-foreground">Days</div>
					<div className="text-2xl font-bold tabular-nums text-primary">
						{timeLeft.days}
					</div>
				</div>
				<div className="w-max">
					<div className="text-sm text-muted-foreground">Hours</div>
					<div className="text-2xl font-bold tabular-nums text-primary">
						{timeLeft.hours}
					</div>
				</div>
				<div className="w-max">
					<div className="text-sm text-muted-foreground">Minutes</div>
					<div className="text-2xl font-bold tabular-nums text-primary">
						{timeLeft.minutes}
					</div>
				</div>
				<div className="w-max">
					<div className="text-sm text-muted-foreground">Seconds</div>
					<div className="text-2xl font-bold tabular-nums text-primary">
						{timeLeft.seconds}
					</div>
				</div>
			</div>
		</div>
	)
}
