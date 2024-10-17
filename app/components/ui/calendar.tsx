import {type FieldMetadata, useInputControl} from '@conform-to/react'
import {Calendar02Icon} from '@hugeicons/react'
import {ChevronLeftIcon, ChevronRightIcon} from '@radix-ui/react-icons'
import {
	add,
	differenceInSeconds,
	format,
	getHours,
	getMinutes,
	isBefore,
	startOfDay,
} from 'date-fns'
import * as React from 'react'
import {useCallback} from 'react'
import {
	DayPicker,
	type SelectRangeEventHandler,
	type SelectSingleEventHandler,
} from 'react-day-picker'
import {type z} from 'zod'
import {Button, buttonVariants} from '~/components/ui/button'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {type EventFormSchema} from '~/routes/events+/__event_form'
import {cn} from '~/utils/misc'
import {ErrorList} from '../forms'
import {Label} from '../label'
import {Popover, PopoverContent, PopoverTrigger} from './popover'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './select'
import {Switch} from './switch'

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
	className,
	classNames,
	showOutsideDays = true,
	...props
}: CalendarProps) {
	return (
		<DayPicker
			showOutsideDays={showOutsideDays}
			className={cn('p-3', className)}
			classNames={{
				months: 'flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0',
				month: 'space-y-4',
				caption: 'flex justify-center pt-1 relative items-center',
				caption_label: 'text-sm font-medium',
				nav: 'space-x-1 flex items-center',
				nav_button: cn(
					buttonVariants({variant: 'outline'}),
					'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100',
				),
				nav_button_previous: 'absolute left-1',
				nav_button_next: 'absolute right-1',
				table: 'w-full border-collapse space-y-1',
				head_row: 'flex',
				head_cell:
					'text-muted-foreground rounded-md w-8 font-normal text-[0.8rem]',
				row: 'flex w-full mt-2',
				cell: cn(
					'relative p-0 text-center text-sm focus-within:relative focus-within:z-20 [&:has([aria-selected])]:bg-accent [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected].day-range-end)]:rounded-r-md',
					props.mode === 'range'
						? '[&:has(>.day-range-end)]:rounded-r-md [&:has(>.day-range-start)]:rounded-l-md first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md'
						: '[&:has([aria-selected])]:rounded-md',
				),
				day: cn(
					buttonVariants({variant: 'ghost'}),
					'h-8 w-8 p-0 font-normal aria-selected:opacity-100',
				),
				day_range_start: 'day-range-start',
				day_range_end: 'day-range-end',
				day_selected:
					'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
				day_today: 'text-primary',
				day_outside:
					'day-outside text-muted-foreground opacity-50  aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30',
				day_disabled: 'text-muted-foreground opacity-50',
				day_range_middle:
					'aria-selected:bg-accent aria-selected:text-accent-foreground',
				day_hidden: 'invisible',
				...classNames,
			}}
			components={{
				IconLeft: ({...props}) => <ChevronLeftIcon className="h-4 w-4" />,
				IconRight: ({...props}) => <ChevronRightIcon className="h-4 w-4" />,
			}}
			{...props}
		/>
	)
}
Calendar.displayName = 'Calendar'

type DateTimePickerProps = CalendarProps & {
	startDate: FieldMetadata<z.infer<typeof EventFormSchema>['startDate']>
	endDate: FieldMetadata<z.infer<typeof EventFormSchema>['endDate']>
	isSingleDay: boolean
	setIsSingleDay?: React.Dispatch<React.SetStateAction<boolean>>
	label?: string
}

const timeOptions = Array.from({length: 24 * 4}, (_, i) => {
	const hour = Math.floor(i / 4)
	const minute = (i % 4) * 15
	return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
})

export function DateTimePicker(props: DateTimePickerProps) {
	const startDate = useInputControl(props.startDate)
	const endDate = useInputControl(props.endDate)
	const {isSingleDay, setIsSingleDay} = props
	const dateFormat = 'LLL dd, y'
	const breakpoint = useBreakpoint()
	const startHour = (startDate.value ? getHours(startDate.value) : 12)
		.toString()
		.padStart(2, '0')
	const endHour = (
		endDate.value
			? getHours(endDate.value)
			: startDate.value
				? getHours(add(startDate.value, {hours: 1}).toString())
				: 12
	)
		.toString()
		.padStart(2, '0')
	const startMinute = (
		startDate.value && getMinutes(startDate.value) % 15 === 0
			? getMinutes(startDate.value)
			: 0
	)
		.toString()
		.padStart(2, '0')
	const endMinute = (
		endDate.value && getMinutes(endDate.value) % 15 === 0
			? getMinutes(endDate.value)
			: 0
	)
		.toString()
		.padStart(2, '0')
	const onRangeDateSelect: SelectRangeEventHandler = useCallback(
		range => {
			const from = range?.from
			const to = range?.to
			if (startDate.value) {
				const hours = getHours(startDate.value)
				const minutes = getMinutes(startDate.value)
				from?.setHours(hours, minutes, 0, 0)
			} else {
				from?.setHours(12, 0, 0, 0)
			}
			if (endDate.value) {
				const hours = getHours(endDate.value)
				const minutes = getMinutes(endDate.value)
				to?.setHours(hours, minutes, 0, 0)
			} else {
				to?.setHours(12, 0, 0, 0)
			}
			startDate.change(from?.toString())
			endDate.change(to?.toString())
		},
		[startDate, endDate],
	)
	const onSingleDateSelect: SelectSingleEventHandler = useCallback(
		date => {
			const newDate = date ? new Date(date) : undefined
			if (startDate.value) {
				const hours = getHours(startDate.value)
				const minutes = getMinutes(startDate.value)
				newDate?.setHours(hours, minutes, 0, 0)
			} else {
				newDate?.setHours(12, 0, 0, 0)
			}
			startDate.change(newDate?.toString())
			endDate.change(newDate?.toString())
		},
		[startDate, endDate],
	)
	const onStartTimeChange = useCallback(
		(value: string) => {
			const [hours, minutes] = value.split(':').map(Number)
			if (!startDate.value) return

			const diff = endDate.value
				? differenceInSeconds(endDate.value, startDate.value)
				: 0
			const newDate = new Date(startDate.value)
			newDate.setHours(hours, minutes, 0, 0)
			startDate.change(newDate.toString())
			if (endDate.value) {
				const newEndDate = add(newDate, {seconds: diff})
				endDate.change(newEndDate.toString())
			}
		},
		[endDate, startDate],
	)
	const onEndTimeChange = useCallback(
		(value: string) => {
			const [hours, minutes] = value.split(':').map(Number)
			if (!endDate.value) return

			const newDate = new Date(endDate.value)
			newDate.setHours(hours, minutes, 0, 0)
			endDate.change(newDate.toString())
		},
		[endDate],
	)
	const onCheckedChange = useCallback(
		(checked: boolean) => {
			setIsSingleDay?.(checked)
			if (checked) {
				endDate.change(startDate.value)
			}
		},
		[setIsSingleDay, startDate, endDate],
	)

	React.useEffect(() => {
		if (!endDate.value && startDate.value) {
			endDate.change(add(startDate.value, {hours: 1}).toISOString())
		}
	}, [endDate, startDate.value])

	return (
		<div className="flex flex-col">
			{props.label ? (
				<Label
					htmlFor={props.startDate.id}
					children={
						<div>
							<span>{props.label}</span>
						</div>
					}
					className="mb-2"
				/>
			) : null}
			<Popover>
				<PopoverTrigger asChild>
					<Button
						id="date"
						variant={'outline'}
						className={cn(
							'justify-start text-left font-normal bg-white/50 !text-foreground overflow-hidden',
							{'text-muted-foreground': !startDate.value},
						)}
					>
						<Calendar02Icon className="mr-2 h-4 w-4 shrink-0" />
						{startDate.value ? (
							isSingleDay ? (
								setIsSingleDay ? (
									<>
										{format(startDate.value, dateFormat)} from {startHour}:
										{startMinute} to {endHour}:{endMinute}
									</>
								) : (
									<>
										{format(startDate.value, dateFormat)} at {startHour}:
										{startMinute}
									</>
								)
							) : (
								<>
									{format(startDate.value, dateFormat)} at {startHour}:
									{startMinute}
									{endDate.value
										? ` - ${format(endDate.value, dateFormat)} at ${endHour}:${endMinute}`
										: null}
								</>
							)
						) : (
							<span>Pick a date</span>
						)}
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-auto p-0 max-w-none" align="start">
					{setIsSingleDay ? (
						<div className="flex items-center gap-2 p-3">
							<span
								className={cn(isSingleDay ? 'text-primary' : 'text-gray-500')}
							>
								Single Day
							</span>
							<Switch
								id="single-day"
								checked={isSingleDay}
								onCheckedChange={onCheckedChange}
							/>
						</div>
					) : null}
					<div className="flex flex-col sm:flex-row">
						{!setIsSingleDay || isSingleDay ? (
							<Calendar
								mode="single"
								defaultMonth={
									startDate.value ? new Date(startDate.value) : new Date()
								}
								selected={
									startDate.value ? new Date(startDate.value) : undefined
								}
								onSelect={onSingleDateSelect}
								disabled={date => isBefore(date, startOfDay(new Date()))}
							/>
						) : (
							<Calendar
								mode="range"
								defaultMonth={
									startDate.value ? new Date(startDate.value) : new Date()
								}
								selected={{
									from: startDate.value ? new Date(startDate.value) : undefined,
									to: endDate.value ? new Date(endDate.value) : undefined,
								}}
								onSelect={onRangeDateSelect}
								numberOfMonths={breakpoint.md ? 2 : 1}
								disabled={date => isBefore(date, startOfDay(new Date()))}
							/>
						)}
					</div>
					<div className="grid grid-cols-2 gap-4 p-3">
						<div
							className={cn('grid gap-2', setIsSingleDay ? '' : 'col-span-2')}
						>
							<Label htmlFor="start-time">
								{setIsSingleDay ? 'Start Time' : 'Time'}
							</Label>
							<Select
								value={`${startHour}:${startMinute}`}
								onValueChange={onStartTimeChange}
							>
								<SelectTrigger id="start-time">
									<SelectValue placeholder="Select start time" />
								</SelectTrigger>
								<SelectContent>
									{timeOptions.map(time => (
										<SelectItem key={time} value={time}>
											{time}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{setIsSingleDay ? (
							<div className="grid gap-2">
								<Label htmlFor="end-time">End Time</Label>
								<Select
									value={`${endHour}:${endMinute}`}
									onValueChange={onEndTimeChange}
								>
									<SelectTrigger id="end-time">
										<SelectValue placeholder="Select end time" />
									</SelectTrigger>
									<SelectContent>
										{timeOptions.map(time => (
											<SelectItem key={time} value={time}>
												{time}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						) : null}
					</div>
				</PopoverContent>
			</Popover>
			<div className={cn('min-h-[32px] px-4 pb-3 pt-1')}>
				<ErrorList
					id={
						props.startDate.errors
							? props.startDate.errorId
							: props.endDate.errors && setIsSingleDay
								? props.endDate.errorId
								: undefined
					}
					errors={[
						...(props.startDate.errors ? props.startDate.errors : []),
						...(props.endDate.errors && setIsSingleDay
							? props.endDate.errors
							: []),
					]}
				/>
			</div>
		</div>
	)
}

export {Calendar}
