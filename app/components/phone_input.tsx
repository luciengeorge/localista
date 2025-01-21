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

import {Tick02Icon, UnfoldMoreIcon} from '@hugeicons/react'
import {cn} from '~/utils/misc'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {Input, type InputProps} from './ui/input'
import {ScrollArea} from './ui/scroll-area'

type PhoneInputProps = Omit<
	React.InputHTMLAttributes<HTMLInputElement>,
	'onChange' | 'value'
> &
	Omit<Props<typeof RpnInput>, 'onChange'> & {
		onChange?: (value: Value) => void
		loading?: boolean
	}

const PhoneInput: React.ForwardRefExoticComponent<PhoneInputProps> =
	React.forwardRef<React.ElementRef<typeof RpnInput>, PhoneInputProps>(
		({className, onChange, loading, ...props}, ref) => {
			return (
				<div className="relative">
					<RpnInput
						ref={ref}
						className={cn('flex', className)}
						flagComponent={FlagComponent}
						countrySelectComponent={CountrySelect}
						inputComponent={InputComponent}
						international={true}
						// @ts-ignore
						onChange={value => onChange?.(value || '')}
						{...props}
					/>
					{loading ? (
						<div className="absolute top-1/2 -translate-y-1/2 right-3 z-10">
							<Spinner className="size-4 text-primary " active />
						</div>
					) : null}
				</div>
			)
		},
	)
PhoneInput.displayName = 'PhoneInput'

const InputComponent = React.forwardRef<HTMLInputElement, InputProps>(
	({className, ...props}, ref) => (
		<Input
			className={cn('rounded-e-lg rounded-s-none', className)}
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
					className={cn(
						'gap-1 rounded-e-none rounded-s-lg !px-3 !py-2 border border-border hover:!ring-primary hover:!border-input',
					)}
					disabled={disabled}
				>
					<FlagComponent country={value} countryName={value} />
					<UnfoldMoreIcon
						className={cn(
							'-mr-2 h-4 w-4 opacity-50',
							disabled ? 'hidden' : 'opacity-100',
						)}
					/>
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[300px]">
				<Command>
					<CommandList>
						<div className="h-72 overflow-y-auto">
							<CommandInput
								placeholder="Search country..."
								className="border-input focus:!border-input m-2 focus:!ring-primary"
							/>
							<ScrollArea>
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
												{option.value ? (
													<span className="text-foreground/50 text-sm">
														{`+${getCountryCallingCode(option.value)}`}
													</span>
												) : null}
												<Tick02Icon
													className={cn(
														'ml-auto h-4 w-4',
														option.value === value
															? 'opacity-100'
															: 'opacity-0',
													)}
												/>
											</CommandItem>
										))}
								</CommandGroup>
							</ScrollArea>
						</div>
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
			{Flag ? <Flag title={countryName} /> : null}
		</span>
	)
}
FlagComponent.displayName = 'FlagComponent'

export {PhoneInput}
