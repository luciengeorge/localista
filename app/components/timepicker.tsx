import {Clock01Icon} from '@hugeicons/react'
import {useRef} from 'react'
import {Label} from './label'
import {TimePickerInput} from './timepicker_input'

interface TimePickerProps {
	date: string | undefined
	setDate: (date: string | undefined) => void
}

export function TimePicker({date, setDate}: TimePickerProps) {
	const minuteRef = useRef<HTMLInputElement>(null)
	const hourRef = useRef<HTMLInputElement>(null)

	return (
		<div className="flex items-end gap-2">
			<div className="grid gap-1 text-center">
				<Label htmlFor="hours" className="text-xs">
					Hours
				</Label>
				<TimePickerInput
					picker="hours"
					date={date}
					setDate={setDate}
					ref={hourRef}
					onRightFocus={() => minuteRef.current?.focus()}
				/>
			</div>
			<div className="grid gap-1 text-center">
				<Label htmlFor="minutes" className="text-xs">
					Minutes
				</Label>
				<TimePickerInput
					picker="minutes"
					date={date}
					setDate={setDate}
					ref={minuteRef}
					onLeftFocus={() => hourRef.current?.focus()}
				/>
			</div>
			<div className="flex h-10 items-center">
				<Clock01Icon className="ml-2 h-4 w-4" />
			</div>
		</div>
	)
}
