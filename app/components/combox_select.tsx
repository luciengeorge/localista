import {
	MultiplicationSignIcon,
	Tick02Icon,
	UnfoldMoreIcon,
} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type action as removePossibleValueAction} from '~/routes/api+/customFields+/$id.removePossibleValue'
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
import {ScrollArea} from './ui/scroll-area'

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
	possibleValues: externalPossibleValues,
	label: externalLabel,
	loading,
	errors,
	selectCustomFieldId,
}: ComboboxSelectProps) {
	const [open, setOpen] = useState(false)
	const [queryValue, setQueryValue] = useState('')
	const [possibleValues, setPossibleValues] = useState(
		externalPossibleValues.sort((a, b) => a.localeCompare(b)),
	)
	const filteredPossibleValues = possibleValues.filter(pv =>
		pv.toLowerCase().includes(queryValue.toLowerCase()),
	)
	const [newPossibleValues, setNewPossibleValues] = useState<string[]>([])
	function addSetNewPossibleValue(newValue: string) {
		setNewPossibleValues(prev =>
			[...prev, newValue].sort((a, b) => a.localeCompare(b)),
		)
		onValueChange(newValue)
		close()
	}

	const csrfToken = useAuthenticityToken()
	const removePossibleValueFetcher =
		useFetcher<typeof removePossibleValueAction>()

	async function removePossibleValue(value: string) {
		const possibleValueIndex = possibleValues.indexOf(value)
		if (
			removePossibleValueFetcher.state === 'idle' &&
			selectCustomFieldId &&
			possibleValueIndex !== -1
		) {
			setPossibleValues(prev =>
				prev.filter((_v, i) => i !== possibleValueIndex),
			)
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('value', value)
			removePossibleValueFetcher.submit(formData, {
				action: `/api/customFields/${selectCustomFieldId}/removePossibleValue`,
				method: 'POST',
			})
		}
	}

	const label = externalLabel
		? externalLabel
		: inputProps.name
			? capitalCase(inputProps.name)
			: undefined

	function close() {
		setOpen(false)
		setQueryValue('')
	}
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
						<CommandList className="pb-0 h-full">
							<ScrollArea>
								{filteredPossibleValues.length === 0 ? (
									<CommandEmpty>No options found.</CommandEmpty>
								) : null}
								<CommandGroup>
									{filteredPossibleValues.map(possibleValue => (
										<div
											key={possibleValue}
											className="w-full flex items-center justify-between gap-x-3"
										>
											<CommandItem
												value={possibleValue}
												onSelect={() => {
													onValueChange(possibleValue)
													close()
												}}
												className="grow"
											>
												<Tick02Icon
													className={cn(
														'mr-2 h-4 w-4',
														value === possibleValue
															? 'opacity-100'
															: 'opacity-0',
													)}
												/>
												{possibleValue}
											</CommandItem>
											<button
												type="button"
												onClick={() => removePossibleValue(possibleValue)}
												className="text-muted hover:text-destructive"
											>
												<MultiplicationSignIcon className="size-4" />
											</button>
										</div>
									))}
									{newPossibleValues.map(newValue => (
										<div
											key={newValue}
											className="w-full flex items-center justify-between gap-x-3"
										>
											<CommandItem
												value={newValue}
												onSelect={() => {
													onValueChange(newValue)
													close()
												}}
											>
												<Tick02Icon
													className={cn(
														'mr-2 h-4 w-4',
														value === newValue ? 'opacity-100' : 'opacity-0',
													)}
												/>
												{capitalCase(newValue)}
											</CommandItem>
											<button
												type="button"
												onClick={() => removePossibleValue(newValue)}
												className="text-muted hover:text-destructive"
											>
												<MultiplicationSignIcon className="size-4" />
											</button>
										</div>
									))}
									{selectCustomFieldId ? (
										<NewValueForm
											customFieldId={selectCustomFieldId}
											announceNewValue={addSetNewPossibleValue}
										/>
									) : null}
								</CommandGroup>
							</ScrollArea>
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
