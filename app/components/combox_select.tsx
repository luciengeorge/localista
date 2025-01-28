import {Tick02Icon, UnfoldMoreIcon} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {cn} from '~/utils/misc'
import NewValueForm from './contact_custom_field_new_value'
import {ErrorList} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {Label} from './ui/label'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

interface ComboboxSelectProps {
	value: string | undefined
	onValueChange: (value: string | undefined) => void
	inputProps: React.InputHTMLAttributes<HTMLInputElement> & {
		key: string | undefined
	}
	possibleValues: string[]
	label?: string
	loading?: boolean
	errors?: string[]
	selectCustomFieldId?: string
}

export default function ComboboxSelect({
	value,
	onValueChange,
	inputProps,
	possibleValues,
	label: externalLabel,
	loading,
	errors,
	selectCustomFieldId,
}: ComboboxSelectProps) {
	const [open, setOpen] = useState(false)
	const [queryValue, setQueryValue] = useState('')
	const filteredPossibleValues = possibleValues.filter(pv =>
		pv.toLowerCase().includes(queryValue.toLowerCase()),
	)
	const [newPossibleValues, setNewPossibleValues] = useState<string[]>([])
	function addSetNewPossibleValue(newValue: string) {
		setNewPossibleValues(prev => [...prev, newValue])
		onValueChange(newValue)
	}

	const label = externalLabel
		? externalLabel
		: inputProps.name
			? capitalCase(inputProps.name)
			: undefined
	return (
		<>
			<input {...inputProps} value={value} />
			{label ? <Label>{label}</Label> : null}
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger className="w-full mt-2" asChild>
					<Button
						type="button"
						variant="default"
						role="combobox"
						className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-border bg-accent px-3 py-2 hover:text-primary text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1"
						onClick={() => setOpen(!open)}
					>
						{value ?? `Select the ${label}`}
						{loading ? (
							<Spinner active={true} className="size-4 text-primary" />
						) : (
							<UnfoldMoreIcon className="size-4 opacity-50" />
						)}
					</Button>
				</PopoverTrigger>
				<PopoverContent
					className="!max-w-none w-[--radix-popover-trigger-width] max-h-[--radix-popover-content-available-height]"
					align="start"
				>
					<Command shouldFilter={false} value={value}>
						<CommandInput
							placeholder="Search for an option"
							onValueChange={value => setQueryValue(value)}
						/>
						<CommandList className="pb-0">
							{filteredPossibleValues.length === 0 ? (
								<CommandEmpty>No options found.</CommandEmpty>
							) : null}
							<CommandGroup>
								{filteredPossibleValues.map(possibleValue => (
									<CommandItem
										key={possibleValue}
										value={possibleValue}
										onSelect={() => {
											onValueChange(possibleValue)
										}}
									>
										<Tick02Icon
											className={cn(
												'mr-2 h-4 w-4',
												value === possibleValue ? 'opacity-100' : 'opacity-0',
											)}
										/>
										{possibleValue}
									</CommandItem>
								))}
								{newPossibleValues.map(newValue => (
									<CommandItem
										key={newValue}
										value={newValue}
										onSelect={() => onValueChange(newValue)}
									>
										<Tick02Icon
											className={cn(
												'mr-2 h-4 w-4',
												value === newValue ? 'opacity-100' : 'opacity-0',
											)}
										/>
										{capitalCase(newValue)}
									</CommandItem>
								))}
								{selectCustomFieldId ? (
									<NewValueForm
										customFieldId={selectCustomFieldId}
										announceNewValue={addSetNewPossibleValue}
									/>
								) : null}
							</CommandGroup>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>

			<InputErrorWrapper>
				<ErrorList errors={errors} />
			</InputErrorWrapper>
		</>
	)
}
