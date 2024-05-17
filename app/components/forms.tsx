import {useInputControl} from '@conform-to/react'
import {Combobox} from '@headlessui/react'
import {CheckIcon, ChevronUpDownIcon} from '@heroicons/react/24/outline'
import {useVirtualizer} from '@tanstack/react-virtual'
import clsx from 'clsx'
import React, {useId, useMemo, useState} from 'react'
import {Checkbox, type CheckboxProps} from './checkbox.tsx'
import {Input} from './input.tsx'
import {Label} from './label.tsx'
import {Textarea} from './textarea.tsx'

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
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
	({labelProps, inputProps, errors, className}, ref) => {
		const fallbackId = useId()
		const id = inputProps.id ?? fallbackId
		const errorId = errors?.length ? `${id}-error` : undefined
		return (
			<div className={className}>
				<Label htmlFor={id} {...labelProps} />
				<div className="mt-2">
					<Input
						id={id}
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						ref={ref}
						{...inputProps}
					/>
				</div>
				<div className="min-h-[32px] px-4 pb-3 pt-1">
					{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
				</div>
			</div>
		)
	},
)
Field.displayName = 'Field'

export function TextareaField({
	labelProps,
	textareaProps,
	errors,
	className,
}: {
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>
	errors?: ListOfErrors
	className?: string
}) {
	const fallbackId = useId()
	const id = textareaProps.id ?? textareaProps.name ?? fallbackId
	const errorId = errors?.length ? `${id}-error` : undefined
	return (
		<div className={className}>
			<Label htmlFor={id} {...labelProps} />
			<div className="mt-2">
				<Textarea
					id={id}
					aria-invalid={errorId ? true : undefined}
					aria-describedby={errorId}
					{...textareaProps}
				/>
			</div>
			<div className="min-h-[32px] px-4 pb-3 pt-1">
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</div>
		</div>
	)
}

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
}: {
	className?: string
	labelProps: React.LabelHTMLAttributes<HTMLLabelElement>
	inputProps: React.InputHTMLAttributes<HTMLInputElement>
	errors?: ListOfErrors
	records: string[]
}) {
	const fallbackId = useId()
	const id = inputProps.id ?? fallbackId
	const errorId = errors?.length ? `${id}-error` : undefined
	const [selected, setSelected] = useState(inputProps.defaultValue ?? '')
	const [query, setQuery] = useState('')
	const parentRef = React.useRef<HTMLDivElement>(null)
	const fitleredRecords = useMemo(() => {
		return query === ''
			? records
			: records.filter(record => {
					return record.toLowerCase().includes(query.toLowerCase())
				})
	}, [query, records])

	const rowVirtualizer = useVirtualizer({
		count: fitleredRecords.length,
		estimateSize: () => 32,
		overscan: 10,
		getScrollElement: () => parentRef.current,
	})
	const virtualItems = rowVirtualizer.getVirtualItems()

	return (
		<div className={className}>
			<Combobox
				as="div"
				value={selected}
				onChange={record => {
					setQuery('')
					setSelected(record)
				}}
			>
				<Label htmlFor={id} {...labelProps} />
				<div className="relative mt-2">
					<Combobox.Input
						id={id}
						className="aria-[invalid]:ring-input-invalid flex h-10 w-full rounded-md border border-input focus-visible:border-input focus-visible:ring-primary !bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid]:border-input-invalid"
						aria-invalid={errorId ? true : undefined}
						aria-describedby={errorId}
						onChange={event => setQuery(event.target.value)}
						onFocus={event => event.target.select()}
						onBlur={() => setQuery('')}
						defaultValue={selected}
						{...inputProps}
					/>

					<Combobox.Button className="absolute inset-y-0 right-0 flex items-center rounded-r-md px-2 focus:outline-none">
						<ChevronUpDownIcon
							className="h-5 w-5 text-gray-400"
							aria-hidden="true"
						/>
					</Combobox.Button>

					<div
						className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md"
						ref={parentRef}
					>
						<Combobox.Options className="w-full rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
							{fitleredRecords.length > 0 ? (
								<div
									style={{
										height: `${rowVirtualizer.getTotalSize()}px`,
										width: '100%',
										position: 'relative',
									}}
								>
									{virtualItems.map(item => {
										const record = fitleredRecords[item.index]
										return (
											<Combobox.Option
												key={item.key}
												value={record}
												className={({active}) =>
													clsx(
														'relative cursor-default select-none py-2 pl-3 pr-9',
														active
															? 'bg-primary-600 text-white'
															: 'text-gray-900',
													)
												}
												style={{
													position: 'absolute',
													top: 0,
													left: 0,
													width: '100%',
													height: `${item.size}px`,
													transform: `translateY(${item.start}px)`,
												}}
											>
												{({active, selected}) => (
													<>
														<span
															className={clsx(
																'block truncate',
																selected && 'font-semibold',
															)}
														>
															{record}
														</span>

														{selected && (
															<span
																className={clsx(
																	'absolute inset-y-0 right-0 flex items-center pr-4',
																	active ? 'text-white' : 'text-primary-600',
																)}
															>
																<CheckIcon
																	className="h-5 w-5"
																	aria-hidden="true"
																/>
															</span>
														)}
													</>
												)}
											</Combobox.Option>
										)
									})}
								</div>
							) : (
								<Combobox.Option
									value="No results"
									className="relative cursor-default select-none py-2 pl-3 pr-9 text-gray-500"
									disabled
								>
									No results
								</Combobox.Option>
							)}
						</Combobox.Options>
					</div>
				</div>
			</Combobox>
			<div className={clsx('px-4 pb-3 pt-1 min-h-[32px]')}>
				{errorId ? <ErrorList id={errorId} errors={errors} /> : null}
			</div>
		</div>
	)
}
