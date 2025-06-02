import PlusSignIcon from "@/components/icons/plus-sign-icon";
import XMarkIcon from "@/components/icons/x-mark-icon";
import {Button} from '@/components/ui/button'
import {Label} from '@/components/ui/label'
import {cn} from '@/utils/misc/misc'
import {capitalCase} from 'change-case'
import {useRef, useState} from 'react'
import {ErrorList} from '../forms'
import {InputErrorWrapper} from '../input_error_wrapper'
import {Input} from './input'
import {RadioGroup, RadioGroupItem} from './radio-group'

export type MultiChoiceOption = {
	value: string
	label?: string
	description?: string
}

interface BaseMultiChoiceProps {
	options: MultiChoiceOption[]
	optionNoun?: string
	label?: string
	errors?: string[]
	hideLabel?: boolean
	style?: React.CSSProperties
	onNewOption?: (optionValue: string) => Promise<void>
	onOptionRemove?: (optionValue: string) => Promise<void>
}

interface ControlledMultiChoiceProps extends BaseMultiChoiceProps {
	value: string | undefined
	onValueChange: (newValue: string | undefined) => void
	inputProps?: React.InputHTMLAttributes<HTMLInputElement> & {key?: string}
}

interface UnControlledMultiChoiceProps extends BaseMultiChoiceProps {
	value?: never
	onValueChange?: never
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {key?: string}
}

type ComboBoxProps = ControlledMultiChoiceProps | UnControlledMultiChoiceProps

export default function MultiChoiceInput({
	inputProps,
	value: externalValue,
	onValueChange: externalSetValue,
	options: externalOptions,
	optionNoun,
	label: externalLabel,
	errors,
	onNewOption,
	onOptionRemove,
	hideLabel,
	style,
}: ComboBoxProps) {
	const [options, setOptions] = useState(externalOptions)
	const [newOptions, setNewOptions] = useState<MultiChoiceOption[]>([])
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

	const allOptions = [...options, ...newOptions]

	const [localValue, setLocalValue] = useState('')
	const value = externalValue ?? localValue
	const setValue = (newValue: string) => {
		if (externalSetValue) {
			externalSetValue(newValue)
		} else {
			setLocalValue(newValue)
		}
	}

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
							<XMarkIcon className="size-4" />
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
			{inputProps ? (
				<input
					{...inputProps}
					key={inputProps.key}
					type="hidden"
					value={value}
				/>
			) : null}

			<RadioGroup
				defaultValue={inputProps?.defaultValue as string | undefined}
				onValueChange={setValue}
				className={cn('flex items-center gap-x-3 flex-wrap', {
					'mt-2': hideLabel,
				})}
			>
				{!hideLabel && label ? (
					<Label htmlFor={inputProps?.name} style={{color: style?.color}}>
						{label}
					</Label>
				) : null}
				{allOptions.map(option => (
					<div className="flex items-center space-x-2" key={option.value}>
						<RadioGroupItem
							value={option.value}
							id={option.value}
							style={style}
						/>
						<Label htmlFor={option.value}>{option.label ?? option.value}</Label>
						{onOptionRemove ? (
							<button
								type="button"
								onClick={() => handleRemoveOption(option.value)}
								className="text-muted hover:text-destructive"
							>
								<span className="sr-only">Remove</span>
								<XMarkIcon className="size-4" />
							</button>
						) : null}
					</div>
				))}
			</RadioGroup>
			<NewOptionForm />
			<InputErrorWrapper>
				<ErrorList errors={errors} />
			</InputErrorWrapper>
		</div>
	)
}
