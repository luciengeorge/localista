import {useInputControl} from '@conform-to/react'
import {
	Combobox,
	ComboboxButton,
	ComboboxInput,
	ComboboxOption,
	ComboboxOptions,
	type ComboboxProps,
} from '@headlessui/react'
import {
	Calendar02Icon,
	Cancel01Icon,
	Tick02Icon,
	UnfoldMoreIcon,
} from '@hugeicons/react'
import {Form as RemixForm} from '@remix-run/react'
import {type RemixFormProps} from '@remix-run/react/dist/components'
import {format} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import React, {forwardRef, useEffect, useId, useMemo, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {booleanToString} from '~/utils/forms.ts'
import {cn} from '~/utils/misc'
import {Checkbox, type CheckboxProps} from './checkbox.tsx'
import {InputErrorWrapper} from './input_error_wrapper.tsx'
import {Spinner} from './spinner.tsx'
import {TimePicker} from './timepicker.tsx'
import {TipTapEditor} from './tiptap_editor.tsx'
import {Button} from './ui/button.tsx'
import {Calendar, dateFormat, type CalendarProps} from './ui/calendar.tsx'
import {Input} from './ui/input.tsx'
import {Label} from './ui/label.tsx'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover.tsx'
import {Separator} from './ui/separator.tsx'
import {Switch} from './ui/switch.tsx'
import {Textarea} from './ui/textarea.tsx'

import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'

export type ListOfErrors = Array<string | null | undefined> | null | undefined

export function ErrorList({
	id,
	errors,
	className,
}: {
	className?: string
	errors?: ListOfErrors
	id?: string
}) {
	const errorsToRender = errors?.filter(Boolean)
	if (!errorsToRender?.length) return null
	return (
		<ul id={id} className={cn(className, 'flex flex-col gap-1')}>
			{errorsToRender.map(e => (
				<li key={e} className="text-[10px] text-foreground-destructive">
					{e}
				</li>
			))}
		</ul>
	)
}

export function WarningList({
	id,
	warnings,
	className,
}: {
	id?: string
	warnings?: ListOfErrors
	className?: string
}) {
	const warningsToRender = warnings?.filter(Boolean)
	if (!warningsToRender?.length) return null
	return (
		<ul id={id} className={cn(className, 'flex flex-col gap-1')}>
			{warningsToRender.map(e => (
				<li key={e} className="text-[10px] text-orange-400">
					{e}
				</li>
			))}
		</ul>
	)
}

interface FieldProps {
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {key?: string}
	errors?: ListOfErrors
	className?: string
	suffix?: string | React.ReactNode
	prefix?: string | React.ReactNode
	errorWrapperClassName?: string
	inputWrapperClassName?: string
	labelWrapperClassName?: string
	showClearButton?: boolean
	onClear?: () => void
	loading?: boolean
}

export interface ComboboxRecord {
	id: string
	value: string
	name: string
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
	(
		{
			labelProps,
			inputProps,
			errors,
			className,
			suffix,
			prefix,
			errorWrapperClassName,
			inputWrapperClassName,
			labelWrapperClassName,
			showClearButton = true,
			onClear,
			loading,
		},
		ref,
	) => {
		const fallbackId = useId()
		const [valueControl, setValueControl] = useState(inputProps.defaultValue)
		const id = inputProps.id ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		const {className: inputClassName, required, type} = inputProps

		function clearInput() {
			setValueControl('')
			if (inputProps.onChange) {
				const event = new Event('input', {bubbles: true})
				Object.defineProperty(event, 'target', {writable: false, value: ''})
				inputProps.onChange(
					event as unknown as React.ChangeEvent<HTMLInputElement>,
				)
			}
			onClear?.()
		}

		return (
			<div className={className}>
				<div className={cn('text-left', labelWrapperClassName)}>
					<Label htmlFor={id} {...labelProps} />
					{required && type !== 'hidden' && labelProps.children ? (
						<abbr
							title="required"
							className="no-underline ml-1 text-primary text-lg"
						>
							*
						</abbr>
					) : null}
				</div>
				<div>
					<div className={cn('mt-2 relative', inputWrapperClassName)}>
						{prefix ? (
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
								{prefix}
							</div>
						) : null}
						<Input
							id={id}
							aria-invalid={errorId ? true : undefined}
							aria-describedby={errorId}
							ref={ref}
							{...{
								...inputProps,
								value: inputProps?.value ?? valueControl,
								onChange: e => {
									inputProps?.onChange
										? inputProps.onChange(e)
										: setValueControl(e.target.value)
								},
							}}
							key={inputProps.key || id}
							className={cn(
								{
									'pl-10': prefix,
								},
								inputClassName,
							)}
						/>
						{loading ? (
							<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
								<Spinner className="size-4 text-primary" active />
							</div>
						) : suffix ? (
							<div className="flex items-center pr-3 ml-2 z-10">
								<span className="text-gray-500 sm:text-sm">{suffix}</span>
							</div>
						) : showClearButton && (inputProps?.value || valueControl) ? (
							<button
								type="button"
								className="z-10 absolute right-3 inset-y-0 text-muted hover:text-destructive transition-colors"
								tabIndex={-1}
								onClick={clearInput}
							>
								<span className="sr-only">Clear field</span>
								<Cancel01Icon className="size-4" />
							</button>
						) : null}
					</div>
					<InputErrorWrapper className={errorWrapperClassName}>
						{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
					</InputErrorWrapper>
				</div>
			</div>
		)
	},
)
Field.displayName = 'Field'

type TextAreaFieldProps = {
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
		key?: string
	}
	errors?: ListOfErrors
	className?: string
	wrapperClassName?: string
	loading?: boolean
}

export const TextareaField = React.forwardRef<
	HTMLTextAreaElement,
	TextAreaFieldProps
>(
	(
		{labelProps, textareaProps, errors, className, loading, wrapperClassName},
		ref,
	) => {
		const fallbackId = useId()
		const id = textareaProps.id ?? textareaProps.name ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		const required = textareaProps.required

		return (
			<div className={className}>
				<div>
					<Label htmlFor={id} {...labelProps} />
					{required ? (
						<abbr
							title="required"
							className="no-underline ml-1 text-primary text-lg"
						>
							*
						</abbr>
					) : null}
				</div>
				<div className={cn('mt-2 relative', wrapperClassName)}>
					<Textarea
						id={id}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						{...textareaProps}
						key={textareaProps.key}
						ref={ref}
					/>
					{loading ? (
						<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
							<Spinner className="size-4 text-primary" active />
						</div>
					) : null}
				</div>
				<InputErrorWrapper>
					{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
				</InputErrorWrapper>
			</div>
		)
	},
)
TextareaField.displayName = 'TextareaField'

export type InputControlFieldProps<T> = {
	value: T | undefined
	change: React.Dispatch<React.SetStateAction<T | undefined>>
	focus: () => void
	blur: () => void
}
export const TipTapEditorField = React.forwardRef<
	HTMLDivElement,
	TextAreaFieldProps & {
		field: InputControlFieldProps<string>
	}
>(
	(
		{labelProps, textareaProps, errors, className, wrapperClassName, field},
		ref,
	) => {
		const fallbackId = useId()
		const id = textareaProps.id ?? textareaProps.name ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		const required = textareaProps.required

		return (
			<div className={className}>
				<div>
					<Label htmlFor={id} {...labelProps} />
					{required ? (
						<abbr
							title="required"
							className="no-underline ml-1 text-primary text-lg"
						>
							*
						</abbr>
					) : null}
				</div>
				<div className={cn('mt-2', wrapperClassName)}>
					<TipTapEditor
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						textareaProps={{...textareaProps, id}}
						ref={ref}
						field={field}
					/>
				</div>
				<InputErrorWrapper>
					{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
				</InputErrorWrapper>
			</div>
		)
	},
)
TipTapEditorField.displayName = 'TipTapEditorField'

export function CheckboxField({
	labelProps,
	buttonProps,
	errors,
	className,
	wrapper,
	errorsClassName,
}: {
	labelProps: JSX.IntrinsicElements['label']
	buttonProps: CheckboxProps & {
		name: string
		form: string
		value?: string
	}
	errors?: ListOfErrors
	className?: string
	wrapper?: {
		className?: string
	}
	errorsClassName?: string
}) {
	const fallbackId = useId()
	const {key, defaultChecked, required, ...checkboxProps} = buttonProps
	const checkedValue = buttonProps.value ?? 'on'
	const input = useInputControl({
		key,
		name: buttonProps.name,
		formId: buttonProps.form,
		initialValue: defaultChecked ? checkedValue : undefined,
	})
	const id = buttonProps.id ?? fallbackId
	const errorId = errors?.length ? `${id}-error` : undefined

	return (
		<div className={className}>
			<div className={cn('flex items-center gap-2', wrapper?.className)}>
				<Checkbox
					id={id}
					{...checkboxProps}
					key={key}
					checked={input.value === checkedValue}
					aria-invalid={errorId ? true : undefined}
					aria-describedby={errorId}
					{...buttonProps}
					onCheckedChange={state => {
						input.change(state.valueOf() ? checkedValue : undefined)
						buttonProps.onCheckedChange?.(state)
					}}
					onFocus={event => {
						input.focus()
						buttonProps.onFocus?.(event)
					}}
					onBlur={event => {
						input.blur()
						buttonProps.onBlur?.(event)
					}}
					type="button"
				/>
				<div>
					<Label
						htmlFor={id}
						{...labelProps}
						className="self-center text-body-xs text-muted-foreground"
					/>
					{required ? (
						<abbr
							title="required"
							className="no-underline ml-1 text-primary text-lg"
						>
							*
						</abbr>
					) : null}
				</div>
			</div>
			<div className={cn('px-4 pb-3 pt-1', errorsClassName)}>
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</div>
		</div>
	)
}

export function ComboboxField({
	className,
	labelProps,
	inputProps,
	errors,
	records,
	errorsClassNameWrapper,
	comboBoxProps,
}: {
	className?: string
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {
		key?: string
	}
	errors?: ListOfErrors
	records: Array<ComboboxRecord>
	errorsClassNameWrapper?: string
	comboBoxProps: ComboboxProps<ComboboxRecord, boolean>
}) {
	const fallbackId = useId()
	const id = inputProps.id ?? fallbackId
	const required = inputProps.required
	const errorId = errors?.length ? `${id}-error` : undefined
	const [selected, setSelected] = useState<Array<ComboboxRecord>>([])
	const {onChange, ...comboProps} = comboBoxProps
	const [query, setQuery] = useState('')
	const fitleredRecords = useMemo(() => {
		return query === ''
			? records
			: records.filter(record => {
					return record.name.toLowerCase().includes(query.toLowerCase())
				})
	}, [query, records])

	const {className: inputClassName, children, ...props} = inputProps
	const propsDefaultValue = props.defaultValue
	const defaultValue: ComboboxRecord[] | undefined = React.useMemo(() => {
		if (
			typeof propsDefaultValue === 'string' ||
			typeof propsDefaultValue === 'number'
		) {
			const filteredRecords = records.filter(
				record => record.value === String(propsDefaultValue),
			)
			return filteredRecords.length > 0 ? filteredRecords : undefined
		} else if (Array.isArray(propsDefaultValue)) {
			const filteredRecords = records.filter(record =>
				propsDefaultValue.includes(record.value),
			)
			return filteredRecords.length > 0 ? filteredRecords : undefined
		}
		return undefined
	}, [propsDefaultValue, records])

	useEffect(() => {
		const defaultSelected = records.find(
			record =>
				record.value === inputProps.defaultValue ||
				record.value === inputProps.value,
		)
		setSelected((defaultSelected ? [defaultSelected] : []).filter(Boolean))
	}, [inputProps.defaultValue, inputProps.value, records])

	return (
		<div className={className}>
			<Combobox
				as="div"
				className="relative"
				value={selected}
				virtual={{options: fitleredRecords}}
				onChange={records => {
					onChange && onChange(records)
					return records
						? setSelected(Array.isArray(records) ? records : [records])
						: setSelected([])
				}}
				{...comboProps}
			>
				{({activeOption}) => (
					<>
						<div className={cn(labelProps.children ? null : 'sr-only')}>
							<Label htmlFor={id} {...labelProps} />
							{required && labelProps.children ? (
								<abbr
									title="required"
									className="no-underline ml-1 text-primary text-lg"
								>
									*
								</abbr>
							) : null}
						</div>
						<div
							className={cn('relative', labelProps.children ? 'mt-2' : null)}
						>
							<ComboboxInput<ComboboxRecord[]>
								id={id}
								className={cn(
									'flex min-h-9 w-full rounded-md border border-border bg-accent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
									inputClassName,
								)}
								aria-invalid={errorId ? true : undefined}
								aria-describedby={errorId}
								onChange={event => setQuery(event.target.value)}
								onFocus={event => event.target.select()}
								onBlur={() => setQuery('')}
								// @ts-ignore
								defaultValue={defaultValue}
								displayValue={records => records.map(r => r?.name).join(', ')}
								{...props}
								key={props.key}
							/>

							<ComboboxButton className="absolute inset-y-0 right-0 flex items-center rounded-r-md px-2 focus:outline-none">
								<UnfoldMoreIcon
									className="size-4 text-gray-400"
									aria-hidden="true"
								/>
							</ComboboxButton>
						</div>
						<div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md shadow-lg">
							<ComboboxOptions className="w-full rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm empty:invisible">
								{({option}: {option: ComboboxRecord}) => (
									<ComboboxOption
										// @ts-ignore
										key={option.id}
										value={option}
										className={cn(
											'relative cursor-pointer select-none py-2 px-3 pr-9 w-full',
											selected.includes(option)
												? '!bg-primary !text-white'
												: 'text-secondary-950',
											activeOption === option && 'bg-background',
										)}
									>
										{prop => (
											<>
												<span
													className={cn(
														'block truncate',
														prop.selected && 'font-semibold',
													)}
												>
													{option.name}
												</span>

												{selected.includes(option) && (
													<span
														className={cn(
															'absolute inset-y-0 right-0 flex items-center pr-4',

															selected.includes(option)
																? 'text-white'
																: 'text-primary',
														)}
													>
														<Tick02Icon className="size-5" aria-hidden="true" />
													</span>
												)}
											</>
										)}
									</ComboboxOption>
								)}
							</ComboboxOptions>
						</div>
					</>
				)}
			</Combobox>
			<InputErrorWrapper className={errorsClassNameWrapper}>
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</InputErrorWrapper>
		</div>
	)
}

export const Form = forwardRef<HTMLFormElement, RemixFormProps>(
	({method, children, ...props}, ref) => {
		const postMethodRegex = /^post$/i
		return (
			<RemixForm {...props} method={method} ref={ref}>
				{method?.match(postMethodRegex) ? (
					<>
						<AuthenticityTokenInput />
						<HoneypotInputs />
					</>
				) : null}
				{children}
			</RemixForm>
		)
	},
)
Form.displayName = 'Form'

type SwitchFieldBaseProps = {
	disabled?: boolean
	disabledMessage?: string
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
	labelProps?: React.LabelHTMLAttributes<HTMLLabelElement>
}

type SwitchFieldControlledProps = SwitchFieldBaseProps & {
	value: 'on' | 'off'
	onValueChange: (value: 'on' | 'off') => void
}

type SwitchFieldUnControlledProps = SwitchFieldBaseProps & {
	value?: never
	onValueChange?: never
}

type SwitchFieldProps =
	| SwitchFieldControlledProps
	| SwitchFieldUnControlledProps

export const SwitchField = forwardRef<HTMLInputElement, SwitchFieldProps>(
	(
		{value, onValueChange, disabled, disabledMessage, inputProps, labelProps},
		ref,
	) => {
		const [localValue, setLocalValue] = React.useState<'on' | 'off'>(
			(inputProps?.defaultValue as 'on' | 'off' | undefined) ?? 'off',
		)

		return (
			<div className="flex flex-col gap-y-2 mb-6">
				<input
					{...inputProps}
					ref={ref}
					value={value ?? localValue}
					type="hidden"
				/>
				{labelProps?.children ? (
					<Label
						htmlFor={inputProps?.id}
						{...labelProps}
						className={cn({'opacity-50': disabled})}
					/>
				) : null}
				<Tooltip>
					<TooltipTrigger className="w-fit" type="button">
						<Switch
							disabled={disabled}
							checked={value ? value === 'on' : localValue === 'on'}
							onCheckedChange={checked => {
								const convertedValue = booleanToString(checked)
								onValueChange
									? onValueChange(convertedValue)
									: setLocalValue(convertedValue)
							}}
						/>
					</TooltipTrigger>
					{disabled && disabledMessage ? (
						<TooltipContent side="bottom" align="start">
							{disabledMessage}
						</TooltipContent>
					) : null}
				</Tooltip>
			</div>
		)
	},
)
SwitchField.displayName = 'SwitchField'

interface CalendarFieldProps {
	calendarProps: CalendarProps & {
		dateField: InputControlFieldProps<string>
		timezone?: string
	}
	inputProps: React.InputHTMLAttributes<HTMLInputElement>
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	wrapperProps?: React.HTMLAttributes<HTMLDivElement>
	errors?: ListOfErrors
	showClearButton?: boolean
	highContrast?: boolean
}

export function CalendarField({
	calendarProps,
	inputProps,
	labelProps,
	wrapperProps,
	showClearButton,
	highContrast,
}: CalendarFieldProps) {
	const {dateField, timezone = 'UTC', ...otherCalendarProps} = calendarProps

	// Convert once for display
	const displayDate = dateField.value
		? toZonedTime(new Date(dateField.value), timezone)
		: undefined

	return (
		<div {...wrapperProps}>
			<Label {...labelProps} />
			<input {...inputProps} />
			<Popover>
				<div className="w-fit flex items-center gap-x-2 my-2">
					<PopoverTrigger asChild>
						<Button
							id="date"
							variant={highContrast ? 'default' : 'ghost'}
							className={cn(
								'items-center justify-start',
								{
									'text-muted-foreground': !displayDate,
								},
								{'bg-accent': highContrast},
							)}
						>
							<Calendar02Icon className="mr-2 h-4 w-4 shrink-0" />
							{displayDate ? (
								format(displayDate, dateFormat)
							) : (
								<span>Pick a date</span>
							)}
						</Button>
					</PopoverTrigger>
					{dateField.value && showClearButton ? (
						<button type="button" onClick={() => dateField.change(undefined)}>
							<span className="sr-only">clear date</span>
							<Cancel01Icon className="size-4 text-muted hover:text-destructive transition-colors" />
						</button>
					) : null}
				</div>
				<PopoverContent>
					<Calendar
						{...otherCalendarProps}
						mode="single"
						selected={displayDate}
						onSelect={newDate => {
							if (!newDate) {
								dateField.change(undefined)
								return
							}
							const utcDate = fromZonedTime(newDate, timezone)
							dateField.change(utcDate.toISOString())
						}}
					/>
					<Separator />
					<div className="p-4 flex items-center justify-center">
						<TimePicker
							date={dateField.value}
							setDate={dateField.change}
							timezone={timezone}
						/>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	)
}
