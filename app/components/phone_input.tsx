import {CheckIcon, ChevronUpDownIcon} from '@heroicons/react/24/outline'

import * as React from 'react'

import RpnInput, {
	getCountryCallingCode,
	type Country,
	type FlagProps,
	type Props,
	type Value,
} from 'react-phone-number-input'

import flags from 'react-phone-number-input/flags'

import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'

import clsx from 'clsx'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Button} from './ui/button'
import {Input, type InputProps} from './ui/input'

type PhoneInputProps = Omit<
	React.InputHTMLAttributes<HTMLInputElement>,
	'onChange' | 'value'
> &
	Omit<Props<typeof RpnInput>, 'onChange'> & {
		onChange?: (value: Value) => void
	}

const PhoneInput: React.ForwardRefExoticComponent<PhoneInputProps> =
	React.forwardRef<React.ElementRef<typeof RpnInput>, PhoneInputProps>(
		({className, onChange, ...props}, ref) => {
			return (
				<RpnInput
					ref={ref}
					className={clsx('flex', className)}
					flagComponent={FlagComponent}
					countrySelectComponent={CountrySelect}
					inputComponent={InputComponent}
					international={true}
					// @ts-ignore
					onChange={value => onChange?.(value || '')}
					{...props}
				/>
			)
		},
	)
PhoneInput.displayName = 'PhoneInput'

const InputComponent = React.forwardRef<HTMLInputElement, InputProps>(
	({className, ...props}, ref) => (
		<Input
			className={clsx('rounded-e-lg rounded-s-none', className)}
			{...props}
			ref={ref}
		/>
	),
)
InputComponent.displayName = 'InputComponent'

type CountrySelectOption = {label: string; value: Country}

type CountrySelectProps = {
	disabled?: boolean
	value: Country
	onChange: (value: Country) => void
	options: CountrySelectOption[]
}

const CountrySelect = ({
	disabled,
	value,
	onChange,
	options,
}: CountrySelectProps) => {
	const handleSelect = React.useCallback(
		(country: Country) => {
			onChange(country)
		},
		[onChange],
	)

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant={'default'}
					className={clsx(
						'flex gap-1 rounded-e-none rounded-s-lg !px-3 !py-2 border border-input hover:!ring-primary hover:!border-input',
					)}
					disabled={disabled}
				>
					<FlagComponent country={value} countryName={value} />
					<ChevronUpDownIcon
						className={clsx(
							'-mr-2 h-4 w-4 opacity-50',
							disabled ? 'hidden' : 'opacity-100',
						)}
					/>
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[300px] p-0">
				<Command>
					<CommandList>
						<ScrollArea className="h-72">
							<CommandInput
								placeholder="Search country..."
								className="border-input focus:!border-input my-2 focus:!ring-primary"
							/>
							<CommandEmpty>No country found.</CommandEmpty>
							<CommandGroup>
								{options
									.filter(x => x.value)
									.map(option => (
										<CommandItem
											className="gap-2"
											key={option.value}
											onSelect={() => handleSelect(option.value)}
										>
											<FlagComponent
												country={option.value}
												countryName={option.label}
											/>
											<span className="flex-1 text-sm">{option.label}</span>
											{option.value && (
												<span className="text-foreground/50 text-sm">
													{`+${getCountryCallingCode(option.value)}`}
												</span>
											)}
											<CheckIcon
												className={clsx(
													'ml-auto h-4 w-4',
													option.value === value ? 'opacity-100' : 'opacity-0',
												)}
											/>
										</CommandItem>
									))}
							</CommandGroup>
						</ScrollArea>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	)
}

const FlagComponent = ({country, countryName}: FlagProps) => {
	const Flag = flags[country]

	return (
		<span className="bg-foreground/20 flex h-4 w-6 overflow-hidden rounded-sm">
			{Flag && <Flag title={countryName} />}
		</span>
	)
}
FlagComponent.displayName = 'FlagComponent'

export {PhoneInput}
