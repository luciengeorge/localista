import {TZDate} from '@date-fns/tz'
import {Alert01Icon, Globe02Icon} from '@hugeicons/react'
// import {parseFormData} from '@mjackson/form-data-parser'
import {
	CalendarField,
	ComboboxField,
	ErrorList,
	type ComboboxRecord,
	type InputControlFieldProps,
} from '@/components/forms.tsx'
import {InputErrorWrapper} from '@/components/input_error_wrapper'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogTitle,
	ResponsiveDialogTrigger,
} from '@/components/ui/responsive-dialog'
import {preserveTime} from '@/utils/date-time/timepicker'
import {toZonedTime} from 'date-fns-tz'
import pluralize from 'pluralize'
import {useCallback, useState} from 'react'
import {type useInputControlType} from '~/app/routes/events+/__event_form'
import {cn} from '~/app/utils/misc/misc'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../ui/tooltip'
import EventDateWidget from '../event-date-widget'

interface EventDateSelectProps {
	dateState: {
		startDate: useInputControlType
		endDate: useInputControlType
		timezone: useInputControlType
	}
	dateErrors: {
		startDate?: string[]
		endDate?: string[]
		timezone?: string[]
	}
	localTimezone: string
	initialTimezone: string
	timezones: ComboboxRecord[]
}

export default function EventDateSelect({
	dateState,
	dateErrors,
	localTimezone,
	initialTimezone,
	timezones,
}: EventDateSelectProps) {
	const {startDate, endDate, timezone: timezoneField} = dateState
	const [timezone, setTimezone] = useState(initialTimezone)

	const aggregatedErrors = Object.values(dateErrors).reduce<string[]>(
		(acc, errors) => acc.concat(errors || []),
		[],
	)

	const onSelectedDate = useCallback(
		(
			selectedDate: Date | undefined,
			dateField: InputControlFieldProps<string>,
		) => {
			if (selectedDate) {
				const existingDate = dateField.value
					? new Date(dateField.value)
					: undefined

				const dateWithPreservedTime = preserveTime(
					selectedDate,
					existingDate,
					timezone,
				)
				dateField.change(dateWithPreservedTime?.toISOString())
			} else {
				dateField.change(undefined)
			}
		},
		[timezone],
	)

	return (
		<ResponsiveDialog>
			<ResponsiveDialogTrigger
				className={cn('p-2 px-4 bg-accent border rounded-lg hover:opacity-75', {
					'border-red-500': aggregatedErrors.length > 0,
				})}
			>
				<>
					<EventDateWidget
						startDate={startDate.value ? new Date(startDate.value) : new Date()}
						endDate={endDate.value ? new Date(endDate.value) : new Date()}
						timezone={timezone}
						color="#000000"
						bgColor="#FFFFFF"
					/>
					{aggregatedErrors.length > 0 ? (
						<p className="flex items-center gap-x-2 text-left text-destructive font-medium text-xs">
							<Alert01Icon className="size-4" />
							{aggregatedErrors.length}{' '}
							{pluralize('error', aggregatedErrors.length)}
						</p>
					) : null}
				</>
			</ResponsiveDialogTrigger>
			<ResponsiveDialogContent>
				<ResponsiveDialogTitle>Change Event Date</ResponsiveDialogTitle>
				<div className="flex w-full">
					<div className="relative flex flex-col items-center justify-around py-3">
						<div className="relative flex size-6 flex-none items-center justify-center bg-accent">
							<div className="size-1.5 rounded-full bg-secondary-100 ring-1 ring-secondary-300" />
						</div>
						<div className="grow flex w-6 justify-center">
							<div className="w-px bg-secondary-200" />
						</div>

						<div className="relative flex size-6 flex-none items-center justify-center bg-accent">
							<div className="size-1.5 rounded-full bg-secondary-100 ring-1 ring-secondary-300" />
						</div>
					</div>
					<div className="grow grid grid-cols-[auto_1fr]">
						<CalendarField
							inputProps={{
								name: 'startDate',
								hidden: true,
								onChange: event => startDate.change(event.target.value),
								defaultValue: startDate.value,
							}}
							calendarProps={{
								mode: 'single',
								selected: startDate.value
									? toZonedTime(new Date(startDate.value), timezone)
									: toZonedTime(new Date(), timezone),
								onSelect: selectedDate => {
									onSelectedDate(selectedDate, startDate)
								},
								dateField: startDate,
								timezone: timezoneField.value,
							}}
							labelProps={{
								htmlFor: 'startDate',
								children: 'Starts at',
								className: '!shrink-0 flex items-center',
							}}
							wrapperProps={{
								className:
									'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
							}}
						/>

						<CalendarField
							inputProps={{
								name: 'endDate',
								hidden: true,
								onChange: event => endDate.change(event.target.value),
								defaultValue: endDate.value,
							}}
							calendarProps={{
								mode: 'single',
								selected: endDate.value
									? new TZDate(endDate.value, timezone || 'UTC')
									: undefined,
								onSelect: selectedDate => {
									onSelectedDate(selectedDate, endDate)
								},
								dateField: endDate,
								timezone: timezoneField.value,
							}}
							labelProps={{
								htmlFor: 'endDate',
								children: 'Ends at',
								className: '!shrink-0 flex items-center',
							}}
							wrapperProps={{
								className:
									'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
							}}
						/>
					</div>
				</div>
				<div className="items-start justify-end grow flex">
					<div className="flex items-center justify-end gap-2">
						<Tooltip>
							<TooltipTrigger asChild>
								<Globe02Icon className="size-4 shrink-0" />
							</TooltipTrigger>
							<TooltipContent>Event timezone</TooltipContent>
						</Tooltip>
						<ComboboxField
							inputProps={{
								name: 'timezone',
								placeholder: 'Select a timezone',
								className: 'bg-accent border-0 shadow-none shrink',
								onChange: event => {
									setTimezone(event.target.value)
								},
								value: timezone,
							}}
							labelProps={{
								htmlFor: 'timezone',
							}}
							records={timezones}
							comboBoxProps={{
								onChange: selectedValue => {
									if (Array.isArray(selectedValue)) {
										timezoneField.change(selectedValue[0].value)
										setTimezone(selectedValue[0].value)
									} else {
										timezoneField.change(selectedValue?.value ?? localTimezone)
										setTimezone(selectedValue?.value ?? localTimezone)
									}
								},
							}}
							errorsClassNameWrapper="min-h-0 p-0"
							className="flex items-center"
						/>
					</div>
				</div>
				<InputErrorWrapper>
					<ErrorList errors={aggregatedErrors} />
				</InputErrorWrapper>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
