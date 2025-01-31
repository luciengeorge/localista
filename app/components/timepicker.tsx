import {Clock01Icon} from '@hugeicons/react'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import {useRef} from 'react'
import {TimePickerInput} from './timepicker_input'
import {Label} from './ui/label'

interface TimePickerProps {
	date: string | undefined
	setDate: (date: string | undefined) => void
	timezone?: string
}

export function TimePicker({date, setDate, timezone = 'UTC'}: TimePickerProps) {
	const minuteRef = useRef<HTMLInputElement>(null)
	const hourRef = useRef<HTMLInputElement>(null)

	const zonedDate = date ? toZonedTime(new Date(date), timezone) : new Date()
	const handleTimeChange = (newZonedDate: Date) => {
		const utcDate = fromZonedTime(newZonedDate, timezone)
		setDate(utcDate.toISOString())
	}

	return (
		<div className="flex items-end gap-2">
			<div className="grid gap-1 text-center">
				<Label htmlFor="hours" className="text-xs">
					Hours
				</Label>
				<TimePickerInput
					picker="hours"
					date={zonedDate.toISOString()}
					setDate={newDate => {
						if (newDate) {
							const newZonedDate = new Date(newDate)
							handleTimeChange(newZonedDate)
						}
					}}
					ref={hourRef}
					onRightFocus={() => minuteRef.current?.focus()}
					timezone={timezone}
				/>
			</div>
			<div className="grid gap-1 text-center">
				<Label htmlFor="minutes" className="text-xs">
					Minutes
				</Label>
				<TimePickerInput
					picker="minutes"
					date={zonedDate.toISOString()}
					setDate={newDate => {
						if (newDate) {
							const newZonedDate = new Date(newDate)
							handleTimeChange(newZonedDate)
						}
					}}
					ref={minuteRef}
					onLeftFocus={() => hourRef.current?.focus()}
					timezone={timezone}
				/>
			</div>
			<div className="flex h-10 items-center">
				<Clock01Icon className="ml-2 h-4 w-4" />
			</div>
		</div>
	)
}
