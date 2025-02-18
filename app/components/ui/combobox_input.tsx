import {
	Cancel01Icon,
	LockedIcon,
	PlusSignIcon,
	Tick02Icon,
	UnfoldMoreIcon,
} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import pluralize from 'pluralize'
import {useRef, useState} from 'react'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Label} from '~/components/ui/label'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {ScrollArea} from '~/components/ui/scroll-area'
import {cn} from '~/utils/misc'
import {ErrorList} from '../forms'
import {InputErrorWrapper} from '../input_error_wrapper'
import {Badge} from './badge'
import {Input} from './input'

export type ComboBoxOption = {
	value: string
	group?: string
	label?: string
	labelClassName?: string
	description?: string
	locked?: boolean
	badge?: {
		label: string
		className?: string
	}
}

interface BaseComboBoxProps {
	options: ComboBoxOption[]
	optionNoun?: string
	open?: boolean
	setOpen?: (newValue: boolean) => void
	label?: string
	placeholder?: string
	searchPlaceholder?: string
	loading?: boolean
	errors?: string[]
	hideLabel?: boolean
	style?: React.CSSProperties
	onNewOption?: (optionValue: string) => Promise<void>
	onOptionRemove?: (optionValue: string) => Promise<void>
}

interface ControlledComboBoxProps extends BaseComboBoxProps {
	value: string | undefined
	onValueChange: (newValue: string | undefined) => void
	inputProps?: React.InputHTMLAttributes<HTMLInputElement> & {key?: string}
}

interface UncontrolledComboBoxProps extends BaseComboBoxProps {
	value?: never
	onValueChange?: never
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {key?: string}
}

type ComboBoxProps = ControlledComboBoxProps | UncontrolledComboBoxProps

export default function ComboBoxInput({
	inputProps,
	open: externalOpen,
	setOpen: externalSetOpen,
	value: externalValue,
	onValueChange: externalSetValue,
	options: externalOptions,
	optionNoun,
	label: externalLabel,
	placeholder,
	searchPlaceholder,
	loading,
	errors,
	onNewOption,
	onOptionRemove,
	hideLabel,
	style,
}: ComboBoxProps) {
	const [options, setOptions] = useState(externalOptions)
	const [newOptions, setNewOptions] = useState<ComboBoxOption[]>([])
	const [newOptionFormOpen, setNewOptionFormOpen] = useState(false)
	const newOptionInputRef = useRef<HTMLInputElement | null>(null)
	const [newOptionSubmitting, setNewOptionSubmitting] = useState(false)

	async function handleNewOption(newValue: string) {
		if (onNewOption) {
			setNewOptionSubmitting(true)
			const localNewOptions = [...newOptions]
			localNewOptions.push({value: newValue})
			setNewOptions(localNewOptions)
			try {
				await onNewOption(newValue)
				setValue(newValue)
			} catch (err) {
				localNewOptions.pop()
				setNewOptions(localNewOptions)
			}
			setNewOptionSubmitting(false)
		}
	}

	async function handleRemoveOption(optionValue: string) {
		if (onOptionRemove && optionValue) {
			const localOptions = [...options]
			const localNewOptions = [...newOptions]
			const optionIndex = localOptions.findIndex(
				option => option.value === optionValue,
			)
			const newOptionIndex = localNewOptions.findIndex(
				option => option.value === optionValue,
			)
			try {
				await onOptionRemove(optionValue)
				if (optionIndex !== -1) {
					localOptions.splice(optionIndex, 1)
					setOptions(localOptions)
				} else if (newOptionIndex !== -1) {
					localNewOptions.splice(newOptionIndex, 1)
					setNewOptions(localNewOptions)
				}
			} catch (err) {
				setNewOptions(localNewOptions)
			}
		}
	}

	const [queryValue, setQueryValue] = useState('')
	const allOptions = [...options, ...newOptions]
	const filteredOptions = allOptions.filter(
		option =>
			option.value.toLowerCase().includes(queryValue.toLowerCase()) ||
			option.label?.toLowerCase().includes(queryValue.toLowerCase()),
	)
	const groupedOptions = filteredOptions.reduce<
		Record<string, ComboBoxOption[]>
	>((acc, option) => {
		const groupKey = option.group ?? 'Ungrouped'
		if (!acc[groupKey]) {
			acc[groupKey] = [option]
		} else {
			acc[groupKey].push(option)
		}
		return acc
	}, {})

	const [localValue, setLocalValue] = useState('')
	const value = externalValue ?? localValue
	const setValue = (newValue: string) => {
		if (externalSetValue) {
			externalSetValue(newValue)
		} else {
			setLocalValue(newValue)
		}
		setOpen(false)
	}

	const [localOpen, setLocalOpen] = useState(false)
	const open = externalOpen ?? localOpen
	const setOpen = externalSetOpen ?? setLocalOpen

	const label = externalLabel
		? externalLabel
		: inputProps?.name
			? capitalCase(inputProps.name)
			: undefined

	function NewOptionForm() {
		return (
			<>
				{newOptionFormOpen ? (
					<div className="flex items-center gap-x-2">
						<Input
							ref={newOptionInputRef}
							type="text"
							placeholder={`New ${optionNoun ? capitalCase(optionNoun) : 'Option'}`}
							onKeyDown={e => {
								if (
									e.key === 'Enter' &&
									newOptionInputRef.current &&
									onNewOption
								)
									handleNewOption(newOptionInputRef.current.value)
							}}
							className="m-2 mt-0 grow bg-secondary-100 rounded-none !border-0 focus:!border-muted !ring-transparent focus:!ring-transparent !outline-none !ring-0"
						/>
						<button
							type="button"
							className="text-muted hover:text-destructive"
							disabled={newOptionSubmitting}
							onClick={() => {
								setNewOptionFormOpen(false)
								if (newOptionInputRef.current)
									newOptionInputRef.current.value = ''
							}}
						>
							<span className="sr-only">Cancel</span>
							<Cancel01Icon className="size-4" />
						</button>
					</div>
				) : onNewOption ? (
					<Button
						type="button"
						variant="ghost"
						onClick={() => {
							setNewOptionFormOpen(true)
							newOptionInputRef.current?.focus()
						}}
						className="text-muted hover:text-primary gap-x-2 text-sm w-full"
						size="sm"
					>
						<PlusSignIcon className="size-4" />
						New {optionNoun ? capitalCase(optionNoun) : 'Option'}
					</Button>
				) : null}
			</>
		)
	}

	return (
		<div>
			{label && !hideLabel ? <Label className="-mt-2">{label}</Label> : null}
			{inputProps ? (
				<input
					{...inputProps}
					key={inputProps.key}
					type="hidden"
					value={value}
				/>
			) : null}
			<Popover open={open} onOpenChange={setOpen} modal={true}>
				<PopoverTrigger className="w-full mt-2" asChild>
					<Button
						type="button"
						variant="default"
						role="combobox"
						className={cn(
							'flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-border bg-accent px-3 py-2 hover:text-primary text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1',
							{'!text-muted-foreground': !value},
						)}
						onClick={() => setOpen(!open)}
						style={{
							color: style?.color,
							backgroundColor: style?.backgroundColor,
						}}
					>
						{value ? (
							<div className="flex items-center gap-x-2">
								<span
									className={
										allOptions.find(opt => opt.value === value)?.labelClassName
									}
								>
									{allOptions.find(opt => opt.value === value)?.label || value}
								</span>
								{allOptions.find(opt => opt.value === value)?.badge ? (
									<Badge
										size="xs"
										className={cn(
											'ml-2 py-0',
											allOptions.find(opt => opt.value === value)!.badge!
												.className,
										)}
									>
										{allOptions.find(opt => opt.value === value)!.badge!.label}
									</Badge>
								) : null}
							</div>
						) : (
							placeholder ||
							`Select ${optionNoun ? (['a', 'e', 'i', 'o', 'u'].includes(optionNoun[0].toLowerCase()) ? 'an' : 'a') : 'an'} ${optionNoun ? optionNoun.toLowerCase() : 'option'}`
						)}
						{loading ? (
							<Spinner active={true} className="size-4 text-primary" />
						) : (
							<UnfoldMoreIcon className="size-4 opacity-50" />
						)}
					</Button>
				</PopoverTrigger>
				<PopoverContent
					className="!max-w-none w-[--radix-popover-trigger-width] rounded-md overflow-hidden"
					align="start"
				>
					<Command shouldFilter={false} value={value}>
						<CommandInput
							placeholder={
								searchPlaceholder ||
								`Search for ${optionNoun ? (['a', 'e', 'i', 'o', 'u'].includes(optionNoun[0].toLowerCase()) ? 'an' : 'a') : 'an'} ${optionNoun ? optionNoun.toLowerCase() : 'option'}`
							}
							onValueChange={value => setQueryValue(value)}
						/>
						<CommandList className="pb-0 h-full">
							<ScrollArea viewPortClassName="!max-h-[calc(var(--radix-popover-content-available-height)-100px)]">
								{filteredOptions.length === 0 ? (
									<CommandEmpty>
										No{' '}
										{optionNoun
											? pluralize(optionNoun.toLowerCase(), 2)
											: 'options'}{' '}
										found.
									</CommandEmpty>
								) : (
									<>
										{Object.entries(groupedOptions).length > 1 ? (
											<>
												{Object.entries(groupedOptions)
													.sort((a, b) => {
														if (a[0] === 'Ungrouped') {
															return 1
														}
														if (b[0] === 'Ungrouped') {
															return -1
														}
														return a[0].localeCompare(b[0])
													})
													.map(([group, options], index) => (
														<CommandGroup
															key={group}
															className={cn({'border-t': index !== 0})}
														>
															{group !== 'Ungrouped' ? (
																<p className="text-xs text-border w-full text-center">
																	{group}
																</p>
															) : null}
															{options.map(option => (
																<div
																	key={option.value}
																	className="w-full flex items-center justify-between"
																>
																	<CommandItem
																		value={option.value}
																		onSelect={() => {
																			setValue(option.value)
																		}}
																		className="grow"
																		disabled={option.locked}
																	>
																		{option.locked ? (
																			<LockedIcon className={'mr-2 h-4 w-4'} />
																		) : value === option.value ? (
																			<Tick02Icon className={'mr-2 h-4 w-4'} />
																		) : null}
																		<span className={option.labelClassName}>
																			{option.label || option.value}
																		</span>
																	</CommandItem>
																	<div className="flex items-center gap-x-3 pr-3">
																		{option.badge ? (
																			<Badge
																				size="sm"
																				className={option.badge.className}
																			>
																				{option.badge.label}
																			</Badge>
																		) : null}
																		{onOptionRemove ? (
																			<button
																				type="button"
																				onClick={() =>
																					handleRemoveOption(option.value)
																				}
																				className="text-muted hover:text-destructive"
																			>
																				<span className="sr-only">Remove</span>
																				<Cancel01Icon className="size-4" />
																			</button>
																		) : null}
																	</div>
																</div>
															))}
															{group === 'Ungrouped' ? <NewOptionForm /> : null}
														</CommandGroup>
													))}
											</>
										) : (
											<CommandGroup>
												{filteredOptions.map(option => (
													<div
														key={option.value}
														className="w-full flex items-center justify-between gap-x-3"
													>
														<CommandItem
															value={option.value}
															onSelect={() => {
																setValue(option.value)
															}}
															className="grow"
															disabled={option.locked}
														>
															{option.locked ? (
																<LockedIcon className={'mr-2 h-4 w-4'} />
															) : value === option.value ? (
																<Tick02Icon className={'mr-2 h-4 w-4'} />
															) : null}
															<span className={option.labelClassName}>
																{option.label || option.value}
															</span>
														</CommandItem>
														<div className="flex items-center gap-x-3 pr-3">
															{option.badge ? (
																<Badge
																	size="sm"
																	className={option.badge.className}
																>
																	{option.badge.label}
																</Badge>
															) : null}
															{onOptionRemove ? (
																<button
																	type="button"
																	onClick={() =>
																		handleRemoveOption(option.value)
																	}
																	className="text-muted hover:text-destructive"
																>
																	<span className="sr-only">Remove</span>
																	<Cancel01Icon className="size-4" />
																</button>
															) : null}
														</div>
													</div>
												))}
												<NewOptionForm />
											</CommandGroup>
										)}
									</>
								)}
							</ScrollArea>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>
			<InputErrorWrapper>
				<ErrorList errors={errors} />
			</InputErrorWrapper>
		</div>
	)
}
