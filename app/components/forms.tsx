import {useInputControl} from '@conform-to/react'
import {
	Combobox,
	ComboboxButton,
	ComboboxInput,
	ComboboxOption,
	ComboboxOptions,
} from '@headlessui/react'
import {CheckIcon, ChevronUpDownIcon} from '@heroicons/react/24/outline'
import clsx from 'clsx'
import React, {useId, useMemo, useState} from 'react'
import {Checkbox, type CheckboxProps} from './checkbox.tsx'
import {Label} from './label.tsx'
import {Input} from './ui/input.tsx'
import {Textarea} from './ui/textarea.tsx'

export type ListOfErrors = Array<string | null | undefined> | null | undefined

export function ErrorList({id, errors}: {errors?: ListOfErrors; id?: string}) {
	const errorsToRender = errors?.filter(Boolean)
	if (!errorsToRender?.length) return null
	return (
		<ul id={id} className="flex flex-col gap-1">
			{errorsToRender.map(e => (
				<li key={e} className="text-[10px] text-foreground-destructive">
					{e}
				</li>
			))}
		</ul>
	)
}

interface FieldProps {
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	inputProps: React.InputHTMLAttributes<HTMLInputElement>
	errors?: ListOfErrors
	className?: string
	suffix?: string | React.ReactNode
	prefix?: string | React.ReactNode
	errorWrapperClassName?: string
	labelWrapperClassName?: string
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
			labelWrapperClassName,
		},
		ref,
	) => {
		const fallbackId = useId()
		const id = inputProps.id ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		const {className: inputClassName} = inputProps

		return (
			<div className={className}>
				<Label htmlFor={id} {...labelProps} />
				<div className={clsx('mt-2 relative', labelWrapperClassName)}>
					{prefix ? (
						<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
							<span className="text-gray-500 sm:text-sm">{prefix}</span>
						</div>
					) : null}
					<Input
						id={id}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						ref={ref}
						{...inputProps}
						key={id}
						className={clsx(
							{
								'pl-6': prefix,
							},
							inputClassName,
						)}
					/>
					{suffix ? (
						<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
							<span className="text-gray-500 sm:text-sm">{suffix}</span>
						</div>
					) : null}
				</div>
				<div
					className={clsx('min-h-[32px] px-4 pb-3 pt-1', errorWrapperClassName)}
				>
					{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
				</div>
			</div>
		)
	},
)
Field.displayName = 'Field'

type TextAreaFieldProps = {
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>
	errors?: ListOfErrors
	className?: string
	wrapperClassName?: string
}

export const TextareaField = React.forwardRef<
	HTMLTextAreaElement,
	TextAreaFieldProps
>(({labelProps, textareaProps, errors, className, wrapperClassName}, ref) => {
	const fallbackId = useId()
	const id = textareaProps.id ?? textareaProps.name ?? fallbackId
	const errorId = errors?.length ? `${id}-error` : undefined
	return (
		<div className={className}>
			<Label htmlFor={id} {...labelProps} />
			<div className={clsx('mt-2', wrapperClassName)}>
				<Textarea
					id={id}
					aria-invalid={errorId ? true : undefined}
					aria-describedby={errorId}
					{...textareaProps}
					ref={ref}
				/>
			</div>
			<div className="min-h-[32px] px-4 pb-3 pt-1">
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</div>
		</div>
	)
})
TextareaField.displayName = 'TextareaField'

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
	const {key, defaultChecked, ...checkboxProps} = buttonProps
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
			<div className={clsx('flex gap-2', wrapper?.className)}>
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
				<label
					htmlFor={id}
					{...labelProps}
					className="self-center text-body-xs text-muted-foreground"
				/>
			</div>
			<div className={clsx('px-4 pb-3 pt-1', errorsClassName)}>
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
}: {
	className?: string
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	inputProps: React.InputHTMLAttributes<HTMLInputElement>
	errors?: ListOfErrors
	records: Array<ComboboxRecord>
	errorsClassNameWrapper?: string
}) {
	const fallbackId = useId()
	const id = inputProps.id ?? fallbackId
	const errorId = errors?.length ? `${id}-error` : undefined
	const [selected, setSelected] = useState<ComboboxRecord | null>(
		records.find(record => record.value === inputProps.defaultValue) ?? null,
	)
	const [query, setQuery] = useState('')
	const fitleredRecords = useMemo(() => {
		return query === ''
			? records
			: records.filter(record => {
					return record.name.toLowerCase().includes(query.toLowerCase())
				})
	}, [query, records])

	const {className: inputClassName, ...props} = inputProps

	return (
		<div className={className}>
			<Combobox
				immediate
				as="div"
				className="relative"
				value={selected}
				virtual={{options: fitleredRecords}}
				onChange={record => {
					setQuery('')
					setSelected(record)
				}}
			>
				{({activeOption}) => (
					<>
						<Label htmlFor={id} {...labelProps} />
						<div className="relative mt-2">
							<ComboboxInput
								id={id}
								className={clsx(
									'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
									inputClassName,
								)}
								aria-invalid={errorId ? true : undefined}
								aria-describedby={errorId}
								onChange={event => setQuery(event.target.value)}
								onFocus={event => event.target.select()}
								onBlur={() => setQuery('')}
								defaultValue={props.defaultValue}
								displayValue={record =>
									// @ts-ignore
									typeof record === 'string' ? record : record?.name
								}
								{...props}
							/>

							<ComboboxButton className="absolute inset-y-0 right-0 flex items-center rounded-r-md px-2 focus:outline-none">
								<ChevronUpDownIcon
									className="h-5 w-5 text-gray-400"
									aria-hidden="true"
								/>
							</ComboboxButton>
						</div>
						<div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md">
							<ComboboxOptions className="w-full rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
								{({option}) => (
									<ComboboxOption
										// @ts-ignore
										key={option.id}
										value={option}
										className={clsx(
											'relative cursor-default select-none py-2 px-3 pr-9 w-full',
											activeOption === option || selected === option
												? '!bg-primary-600 !text-white'
												: 'text-gray-900',
										)}
									>
										{prop => (
											<>
												<span
													className={clsx(
														'block truncate',
														prop.selected && 'font-semibold',
													)}
												>
													{/* @ts-ignore */}
													{option.name}
												</span>

												{selected === option && (
													<span
														className={clsx(
															'absolute inset-y-0 right-0 flex items-center pr-4',
															activeOption === option || selected === option
																? 'text-white'
																: 'text-primary-600',
														)}
													>
														<CheckIcon className="h-5 w-5" aria-hidden="true" />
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
			<div
				className={clsx('px-4 pb-3 pt-1 min-h-[32px]', errorsClassNameWrapper)}
			>
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</div>
		</div>
	)
}
