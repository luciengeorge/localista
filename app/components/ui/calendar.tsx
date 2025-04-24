import {type FieldMetadata} from '@conform-to/react'
import {Calendar02Icon} from '@hugeicons/react'
import {ChevronLeftIcon, ChevronRightIcon} from '@radix-ui/react-icons'
import {
	add,
	differenceInHours,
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
import {useBreakpoint} from '~/hooks/use-breakpoint'
import {type EventFormSchema} from '~/routes/events+/__event_form'
import {cn} from '~/utils/misc/misc'
import {ErrorList} from '../forms'
import {InputErrorWrapper} from '../input_error_wrapper'
import {Label} from './label'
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
export const dateFormat = 'LLL dd, y - HH:mm'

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
				IconLeft: () => <ChevronLeftIcon className="h-4 w-4" />,
				IconRight: () => <ChevronRightIcon className="h-4 w-4" />,
			}}
			{...props}
		/>
	)
}
Calendar.displayName = 'Calendar'

type DateTimePickerProps = CalendarProps & {
	startDateValue?: string
	changeStartDateValue: React.Dispatch<React.SetStateAction<string | undefined>>
	endDateValue?: string
	changeEndDateValue: React.Dispatch<React.SetStateAction<string | undefined>>
	startDate: FieldMetadata<z.infer<typeof EventFormSchema>['startDate']>
	endDate: FieldMetadata<z.infer<typeof EventFormSchema>['endDate']>
	isSingleDay: boolean
	setIsSingleDay?: React.Dispatch<React.SetStateAction<boolean>>
	label?: string
	required?: boolean
}

const timeOptions = Array.from({length: 24 * 4}, (_, i) => {
	const hour = Math.floor(i / 4)
	const minute = (i % 4) * 15
	return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
})

export function DateTimePicker(props: DateTimePickerProps) {
	const {
		isSingleDay,
		startDateValue,
		endDateValue,
		startDate,
		endDate,
		changeStartDateValue: changeStartDate,
		changeEndDateValue: changeEndDate,
		setIsSingleDay,
		required,
	} = props
	const breakpoint = useBreakpoint()
	const startHour = (startDateValue ? getHours(startDateValue) : 12)
		.toString()
		.padStart(2, '0')
	const endHour = (
		endDateValue
			? getHours(endDateValue)
			: startDateValue
				? getHours(add(startDateValue, {hours: 1}).toString())
				: 12
	)
		.toString()
		.padStart(2, '0')
	const startMinute = (
		startDateValue && getMinutes(startDateValue) % 15 === 0
			? getMinutes(startDateValue)
			: 0
	)
		.toString()
		.padStart(2, '0')
	const endMinute = (
		endDateValue && getMinutes(endDateValue) % 15 === 0
			? getMinutes(endDateValue)
			: 0
	)
		.toString()
		.padStart(2, '0')
	const onRangeDateSelect: SelectRangeEventHandler = useCallback(
		range => {
			const from = range?.from
			const to = range?.to
			if (startDateValue) {
				const hours = getHours(startDateValue)
				const minutes = getMinutes(startDateValue)
				from?.setHours(hours, minutes, 0, 0)
			} else {
				from?.setHours(12, 0, 0, 0)
			}
			if (endDateValue) {
				const hours = getHours(endDateValue)
				const minutes = getMinutes(endDateValue)
				to?.setHours(hours, minutes, 0, 0)
			} else {
				to?.setHours(12, 0, 0, 0)
			}
			changeStartDate(from?.toISOString())
			changeEndDate(to?.toISOString())
		},
		[changeEndDate, changeStartDate, endDateValue, startDateValue],
	)
	const onSingleDateSelect: SelectSingleEventHandler = useCallback(
		date => {
			const newDate = date ? new Date(date) : undefined
			if (startDateValue) {
				const hours = getHours(startDateValue)
				const minutes = getMinutes(startDateValue)
				newDate?.setHours(hours, minutes, 0, 0)
			} else {
				newDate?.setHours(12, 0, 0, 0)
			}
			changeStartDate(newDate?.toISOString())
			changeEndDate(newDate?.toISOString())
		},
		[startDateValue, changeStartDate, changeEndDate],
	)
	const onStartTimeChange = useCallback(
		(value: string) => {
			const [hours, minutes] = value.split(':').map(Number)
			if (!startDateValue) {
				changeStartDate(new Date().toISOString())
			}

			const diff = endDateValue
				? differenceInHours(endDateValue, startDateValue!)
				: 0
			const newDate = new Date(startDateValue!)
			if (hours) {
				newDate.setHours(hours, minutes, 0, 0)
			}
			changeStartDate(newDate.toISOString())
			if (endDateValue) {
				const newEndDate = add(newDate, {hours: diff})
				changeEndDate(newEndDate.toISOString())
			}
		},
		[changeEndDate, changeStartDate, endDateValue, startDateValue],
	)
	const onEndTimeChange = useCallback(
		(value: string) => {
			const [hours, minutes] = value.split(':').map(Number)
			if (!endDateValue) return

			const newDate = new Date(endDateValue)
			if (hours) {
				newDate.setHours(hours, minutes, 0, 0)
			}
			changeEndDate(newDate.toISOString())
		},
		[changeEndDate, endDateValue],
	)
	const onCheckedChange = useCallback(
		(checked: boolean) => {
			setIsSingleDay?.(checked)
			if (checked) {
				changeEndDate(startDateValue)
			}
		},
		[setIsSingleDay, changeEndDate, startDateValue],
	)

	React.useEffect(() => {
		if (!endDateValue && startDateValue) {
			changeEndDate(add(startDateValue, {hours: 1}).toISOString())
		}
	}, [changeEndDate, endDateValue, startDateValue])

	return (
		<>
			<div className="flex flex-col">
				<div>
					{props.label ? <Label className="mb-2">{props.label}</Label> : null}
					{required ? (
						<abbr
							title="required"
							className="no-underline text-lg text-primary ml-1"
						>
							*
						</abbr>
					) : null}
				</div>
				<Popover>
					<PopoverTrigger asChild>
						<Button
							id="date"
							variant={'outline'}
							className={cn(
								'justify-start text-left font-normal bg-accent !text-foreground overflow-hidden',
								{'text-muted-foreground': !startDateValue},
								{'mt-2': props.label},
							)}
						>
							<Calendar02Icon className="mr-2 h-4 w-4 shrink-0" />
							{startDateValue ? (
								isSingleDay ? (
									setIsSingleDay ? (
										<>
											{format(startDateValue, dateFormat)} from {startHour}:
											{startMinute} to {endHour}:{endMinute}
										</>
									) : (
										<>
											{format(startDateValue, dateFormat)} at {startHour}:
											{startMinute}
										</>
									)
								) : (
									<>
										{format(startDateValue, dateFormat)} at {startHour}:
										{startMinute}
										{endDateValue
											? ` - ${format(endDateValue, dateFormat)} at ${endHour}:${endMinute}`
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
										startDateValue ? new Date(startDateValue) : new Date()
									}
									selected={
										startDateValue ? new Date(startDateValue) : undefined
									}
									onSelect={onSingleDateSelect}
									disabled={date => isBefore(date, startOfDay(new Date()))}
								/>
							) : (
								<Calendar
									mode="range"
									defaultMonth={
										startDateValue ? new Date(startDateValue) : new Date()
									}
									selected={{
										from: startDateValue ? new Date(startDateValue) : undefined,
										to: endDateValue ? new Date(endDateValue) : undefined,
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
				<InputErrorWrapper>
					<ErrorList
						id={
							startDate.errors
								? startDate.errorId
								: endDate.errors && setIsSingleDay
									? endDate.errorId
									: undefined
						}
						errors={[
							...(startDate.errors ? startDate.errors : []),
							...(endDate.errors && setIsSingleDay ? endDate.errors : []),
						]}
					/>
				</InputErrorWrapper>
			</div>
		</>
	)
}

export {Calendar}
