import {
	MultiplicationSignIcon,
	Tick02Icon,
	UnfoldMoreIcon,
} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import NewValueForm from '~/components/contact_custom_field_new_value'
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

type ComboBoxOption = {
	value: string
	label?: string
	description?: string
	badge?: {
		string: string
		className?: string
	}
}

interface BaseComboBoxProps {
	valueOptions: ComboBoxOption[]
	open?: boolean
	setOpen?: (newValue: boolean) => void
	label?: string
	loading?: boolean
	errors?: string[]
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

export default function ComboBox({
	inputProps,
	open: externalOpen,
	setOpen: externalSetOpen,
	value: externalValue,
	onValueChange: externalSetValue,
	valueOptions,
	label: externalLabel,
	loading,
	errors,
}: ComboBoxProps) {
	const label = externalLabel
		? externalLabel
		: inputProps?.name
			? capitalCase(inputProps.name)
			: undefined

	return (
		<div className="mb-4">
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
		</div>
	)
}
