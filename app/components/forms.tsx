import TickMarkIcon from '@/components/icons/tick-mark-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {useCssSafeId} from '@/hooks/use-css-safe-id.ts'
import {booleanToString} from '@/utils/forms/forms.ts'
import {cn, isTargetInSelection} from '@/utils/misc/misc.ts'
import {useInputControl} from '@conform-to/react'
import {Calendar02Icon, UnfoldMoreIcon} from '@hugeicons/react'
import {format} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import {LoaderCircle} from 'lucide-react'
import React, {
	forwardRef,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ComponentProps,
} from 'react'
import {Form as RemixForm} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {InputErrorWrapper} from './input_error_wrapper.tsx'
import {TimePicker} from './timepicker.tsx'
import {TipTapEditor} from './tiptap-editor.tsx'
import {Badge} from './ui/badge.tsx'
import {Button} from './ui/button.tsx'
import {Calendar, dateFormat, type CalendarProps} from './ui/calendar.tsx'
import {Checkbox, type CheckboxProps} from './ui/checkbox.tsx'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command.tsx'
import {Input, INPUT_CLASSNAMES} from './ui/input.tsx'
import {Label} from './ui/label.tsx'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover.tsx'
import {Separator} from './ui/separator.tsx'
import {Switch} from './ui/switch.tsx'
import {TextArea} from './ui/textarea.tsx'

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
				<li key={e} className="text-[10px] text-destructive-600">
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
	labelProps: ComponentProps<typeof Label>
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
	badgeCrmSync?: string
}

export interface ComboboxRecord {
	id: string
	value: string
	name: string
}

export const EmbeddedField = React.forwardRef<
	HTMLInputElement,
	Pick<
		FieldProps,
		| 'inputProps'
		| 'errors'
		| 'suffix'
		| 'prefix'
		| 'loading'
		| 'inputWrapperClassName'
	> & {
		inputClassName?: string
		optional?: boolean
	}
>(
	(
		{
			inputProps,
			errors,
			suffix,
			prefix,
			inputClassName,
			inputWrapperClassName,
			loading,
			optional,
		},
		ref,
	) => {
		const fallbackId = useCssSafeId()
		const id = inputProps.id ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		const [valueControl, setValueControl] = useState(inputProps.defaultValue)
		const [editing, setEditing] = useState(false)
		const {required} = inputProps

		const hasErrors = errors && errors.length > 0

		const handleClick = useCallback(
			function (e: MouseEvent) {
				if (
					isTargetInSelection(e.target as HTMLElement, {selectionIds: [id]})
				) {
					setEditing(true)
				} else {
					setEditing(false)
				}
			},
			[id],
		)

		useEffect(() => {
			document.addEventListener('click', handleClick)

			return () => document.removeEventListener('click', handleClick)
		}, [handleClick])

		return (
			<>
				<div className={cn('relative w-full mt-2', inputWrapperClassName)}>
					<abbr
						title="required"
						className={cn('no-underline mr-1', {
							'text-2xl text-primary': required,
							'text-sm text-muted-foreground': !required && optional,
						})}
					>
						{required ? '*' : optional ? '(optional)' : ''}
					</abbr>
					{prefix ? (
						<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
							{prefix}
						</div>
					) : null}
					<input
						id={id}
						ref={ref}
						key={inputProps.key || id}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						{...{
							...inputProps,
							value: inputProps?.value ?? valueControl,
							onChange: e => {
								inputProps?.onChange
									? inputProps.onChange(e)
									: setValueControl(e.target.value)
							},
						}}
						className={cn(
							inputClassName,
							'max-w-full outline-none ring-0 focus:outline-none focus:ring-0 focus:border-transparent p-0 border-transparent text-foreground',
							{
								'bg-accent': editing,
								'!bg-destructive/10': hasErrors,
								'text-muted-foreground/75': !valueControl,
							},
						)}
					/>
					{loading ? (
						<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
							<LoaderCircle className="size-4 text-primary animate-spin" />
						</div>
					) : suffix ? (
						<div className="flex items-center pr-3 ml-2 z-10">
							<span className="text-gray-500 sm:text-sm">{suffix}</span>
						</div>
					) : null}
				</div>
				{hasErrors ? (
					<InputErrorWrapper>
						{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
					</InputErrorWrapper>
				) : null}
			</>
		)
	},
)
EmbeddedField.displayName = 'EmbeddedField'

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
			badgeCrmSync,
		},
		ref,
	) => {
		const fallbackId = useCssSafeId()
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
					{labelProps.children ? (
						<Label
							htmlFor={id}
							required={
								required === true &&
								type !== 'hidden' &&
								labelProps.children !== undefined
							}
							{...labelProps}
						/>
					) : null}
					{badgeCrmSync && badgeCrmSync.length ? (
						<Badge variant="primary">{badgeCrmSync}</Badge>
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
								{
									'border-destructive-600 focus:!ring-destructive-600 focus:!border-destructive-600':
										errors && errors.length > 0,
								},
							)}
						/>
						{loading ? (
							<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
								<LoaderCircle className="size-4 text-primary animate-spin" />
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
								<XMarkIcon className="size-4" />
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

export const TextAreaField = React.forwardRef<
	HTMLTextAreaElement,
	TextAreaFieldProps
>(
	(
		{labelProps, textareaProps, errors, className, loading, wrapperClassName},
		ref,
	) => {
		const fallbackId = useCssSafeId()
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
					<TextArea
						id={id}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						{...textareaProps}
						key={textareaProps.key}
						ref={ref}
					/>
					{loading ? (
						<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
							<LoaderCircle className="size-4 text-primary animate-spin" />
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
TextAreaField.displayName = 'TextAreaField'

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
		prefill?: string
	}
>(
	(
		{
			labelProps,
			textareaProps,
			errors,
			className,
			wrapperClassName,
			field,
			prefill,
		},
		ref,
	) => {
		const fallbackId = useCssSafeId()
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
						prefill={prefill}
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
	const fallbackId = useCssSafeId()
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
	labelProps: ComponentProps<typeof Label>
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {
		key?: string
	}
	errors?: ListOfErrors
	records: Array<ComboboxRecord>
	errorsClassNameWrapper?: string
	comboBoxProps?: {
		onChange?: (value: ComboboxRecord | null) => void
	}
}) {
	const fallbackId = useCssSafeId()
	const container = useRef<HTMLDivElement>(null)
	const id = inputProps.id ?? fallbackId
	const required = inputProps.required
	const errorId = errors?.length ? `${id}-error` : undefined
	const [open, setOpen] = useState(false)
	const onChange = comboBoxProps?.onChange
	const [selectedValue, setSelectedValue] = useState<string | undefined>(
		inputProps.value?.toString() || inputProps.defaultValue?.toString(),
	)

	const {
		className: inputClassName,
		children: _children,
		onChange: inputOnChange,
		...props
	} = inputProps

	const selectedRecord = useMemo(() => {
		return records.find(record => record.value === selectedValue)
	}, [records, selectedValue])

	useEffect(() => {
		if (inputProps.value) {
			setSelectedValue(inputProps.value.toString())
		} else if (inputProps.defaultValue) {
			setSelectedValue(inputProps.defaultValue.toString())
		}
	}, [inputProps.value, inputProps.defaultValue])

	const handleSelect = useCallback(
		(value: string) => {
			setSelectedValue(value)
			setOpen(false)

			const selected = records.find(record => record.value === value)

			if (selected && onChange) {
				onChange(selected)
			}

			if (inputOnChange && selected) {
				const event = {
					target: {
						name: inputProps.name,
						value: selected.value,
					},
				} as React.ChangeEvent<HTMLInputElement>
				inputOnChange(event)
			}
		},
		[records, onChange, inputOnChange, inputProps.name],
	)

	return (
		<div className={className} ref={container}>
			<div className={cn(labelProps.children ? 'mb-2' : 'sr-only')}>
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

			<input
				{...props}
				key={props.key}
				type="hidden"
				id={id}
				value={selectedValue}
			/>

			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger
					asChild
					className="[aria-invalid]:!border-destructive-600 focus:[aria-invalid]:!ring-destructive-600 focus:[aria-invalid]:!border-destructive-600"
				>
					<Button
						variant="outline"
						role="combobox"
						aria-expanded={open}
						className={cn(
							INPUT_CLASSNAMES,
							'[&>span]:justify-between [&>span]:w-full',
							!selectedRecord && 'text-muted-foreground',
							inputClassName,
						)}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
					>
						{selectedRecord
							? selectedRecord.name
							: props.placeholder || 'Select...'}
						<UnfoldMoreIcon className="size-4 text-muted-foreground ml-2 shrink-0 opacity-50" />
					</Button>
				</PopoverTrigger>
				<PopoverContent
					className="w-[var(--radix-popover-trigger-width)] min-w-48 p-0"
					container={container.current}
				>
					<Command>
						<CommandInput placeholder="Search..." />
						<CommandList>
							<CommandEmpty>No results found.</CommandEmpty>
							<CommandGroup>
								{records.map(record => (
									<CommandItem
										key={record.id}
										value={record.value}
										onSelect={handleSelect}
										className="flex justify-between"
									>
										{record.name}
										{selectedValue === record.value && (
											<TickMarkIcon className="size-4 text-primary shrink-0" />
										)}
									</CommandItem>
								))}
							</CommandGroup>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>

			<InputErrorWrapper className={errorsClassNameWrapper}>
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</InputErrorWrapper>
		</div>
	)
}

export const Form = forwardRef<
	HTMLFormElement,
	React.ComponentPropsWithoutRef<typeof RemixForm>
>(({method, children, ...props}, ref) => {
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
})
Form.displayName = 'Form'

type SwitchFieldBaseProps = {
	disabled?: boolean
	inputProps: React.InputHTMLAttributes<HTMLInputElement>
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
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
	({value, onValueChange, disabled, inputProps, labelProps}, ref) => {
		const [localValue, setLocalValue] = React.useState<'on' | 'off'>(
			(inputProps.defaultValue as 'on' | 'off' | undefined) ?? 'off',
		)

		return (
			<div className="flex flex-col gap-y-2 mb-6">
				<input
					{...inputProps}
					ref={ref}
					value={value ?? localValue}
					type="hidden"
				/>
				{labelProps.children ? (
					<Label htmlFor={inputProps.id} {...labelProps} />
				) : null}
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
							<XMarkIcon className="size-4 text-muted hover:text-destructive transition-colors" />
						</button>
					) : null}
				</div>
				<PopoverContent className="max-h-none">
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
