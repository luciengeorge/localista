import {
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {TZDate} from '@date-fns/tz'
import {Globe02Icon} from '@hugeicons/react'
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
import {useCallback, useState} from 'react'
import EventDateWidget from '../event-date-widget'

interface EventDateSelectProps {
	fields: {
		startDate: FieldMetadata<string>
		endDate: FieldMetadata<string>
		timezone: FieldMetadata<string>
	}
	localTimezone: string
	initialTimezone: string
	timezones: ComboboxRecord[]
}

export default function EventDateSelect({
	fields,
	localTimezone,
	initialTimezone,
	timezones,
}: EventDateSelectProps) {
	const [open, setOpen] = useState(false)
	const startDate = useInputControl(fields.startDate)
	const endDate = useInputControl(fields.endDate)
	const timezoneField = useInputControl(fields.timezone)
	const [timezone, setTimezone] = useState(initialTimezone)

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
		<>
			<input
				{...getInputProps(fields.startDate, {type: 'hidden'})}
				value={startDate.value}
			/>
			<input
				{...getInputProps(fields.endDate, {type: 'hidden'})}
				value={endDate.value}
			/>
			<input
				{...getInputProps(fields.timezone, {type: 'hidden'})}
				value={timezone}
			/>
			<ResponsiveDialog open={open} onOpenChange={setOpen} modal={false}>
				<ResponsiveDialogTrigger className="p-2 px-4 bg-accent border rounded-lg hover:opacity-75">
					<EventDateWidget
						startDate={startDate.value ? new Date(startDate.value) : new Date()}
						endDate={endDate.value ? new Date(endDate.value) : new Date()}
						timezone={timezone}
						color="#000000"
						bgColor="#FFFFFF"
					/>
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
									htmlFor: fields.startDate.id,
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
									htmlFor: fields.endDate.id,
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
							<Globe02Icon className="size-4 shrink-0" />
							<ComboboxField
								inputProps={{
									placeholder: 'Select a timezone',
									className: 'bg-accent border-0 shadow-none shrink',
									onChange: event => {
										setTimezone(event.target.value)
									},
									value: timezone,
								}}
								labelProps={{
									htmlFor: fields.timezone.id,
								}}
								records={timezones}
								comboBoxProps={{
									onChange: selectedValue => {
										if (Array.isArray(selectedValue)) {
											timezoneField.change(selectedValue[0].value)
											setTimezone(selectedValue[0].value)
										} else {
											timezoneField.change(
												selectedValue?.value ?? localTimezone,
											)
											setTimezone(selectedValue?.value ?? localTimezone)
										}
									},
								}}
								errorsClassNameWrapper="min-h-0 p-0"
								className="flex items-center"
							/>
						</div>
						<InputErrorWrapper>
							{fields.startDate.errors ? (
								<ErrorList
									id={fields.startDate.id}
									errors={fields.startDate.errors}
								/>
							) : null}
							{fields.endDate.errors ? (
								<ErrorList
									id={fields.endDate.id}
									errors={fields.endDate.errors}
								/>
							) : null}
						</InputErrorWrapper>
					</div>
				</ResponsiveDialogContent>
			</ResponsiveDialog>
		</>
	)
}
