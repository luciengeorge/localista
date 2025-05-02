import {
	type FieldMetadata,
	getFieldsetProps,
	getInputProps,
	useInputControl,
} from '@conform-to/react'
import {Tick02Icon, UnfoldMoreIcon} from '@hugeicons/react'
import {
	type Address,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {LoaderCircle} from 'lucide-react'
import {useCallback, useEffect, useState} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import {
	ComboboxField,
	type ComboboxRecord,
	ErrorList,
	Field,
} from '~/components/forms'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {INPUT_CLASSNAMES} from '~/components/ui/input'
import {Label} from '~/components/ui/label'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {type action as placeDetailsAction} from '~/routes/api+/address+/place'
import {type action as addressAction} from '~/routes/api+/address+/search'
import {type AddressSchema} from '~/utils/events/schemas'
import {cn} from '~/utils/misc/misc'

type AddressFieldsetProps = {
	event?: Omit<Event, 'createdAt' | 'updatedAt' | 'clientId'> & {
		address: Pick<
			Address,
			| 'id'
			| 'street'
			| 'street2'
			| 'city'
			| 'state'
			| 'postalCode'
			| 'country'
			| 'latitude'
			| 'longitude'
			| 'placeId'
		> | null
		image:
			| (Pick<EventImage, 'id'> & {
					variants: Array<Pick<EventImageVariant, 'url'>>
			  })
			| null
	}
	config: FieldMetadata<z.infer<typeof AddressSchema>>
	countries: Array<ComboboxRecord>
}

export function AddressFieldset({
	event,
	config,
	countries,
}: AddressFieldsetProps) {
	const address = config.getFieldset()
	const [addressQuery, setAddressQuery] = useState('')
	const csrfToken = useAuthenticityToken()
	const [addressComboboxOpen, setAddressComboboxOpen] = useState(false)
	const addressFetcher = useFetcher<typeof addressAction>()
	const placeDetailsFetcher = useFetcher<typeof placeDetailsAction>()
	const street = useInputControl(address.street)
	const street2 = useInputControl(address.street2)
	const city = useInputControl(address.city)
	const state = useInputControl(address.state)
	const postalCode = useInputControl(address.postalCode)
	const latitude = useInputControl(address.latitude)
	const longitude = useInputControl(address.longitude)
	const placeId = useInputControl(address.placeId)
	const [country, setCountry] = useState(address.country.value)
	const onAddressChange = useCallback(
		(query: string) => {
			if (query === event?.address?.street) return
			addressFetcher.submit(
				{query, csrf: csrfToken},
				{
					method: 'POST',
					action: '/api/address/search',
					encType: 'multipart/form-data',
				},
			)
		},
		[addressFetcher, csrfToken, event?.address?.street],
	)
	const debouncedOnAddressChange = useDebouncedCallback(onAddressChange, 500)

	const onSelectValue = useCallback(
		(value: string) => {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('placeId', value)
			placeDetailsFetcher.submit(formData, {
				method: 'POST',
				action: '/api/address/place',
				encType: 'multipart/form-data',
			})
			setAddressComboboxOpen(false)
		},
		[csrfToken, placeDetailsFetcher],
	)

	useEffect(() => {
		if (
			placeDetailsFetcher.data?.status === 'success' &&
			placeDetailsFetcher.data.address
		) {
			street.change(placeDetailsFetcher.data.address.street || addressQuery)
			street2.change(placeDetailsFetcher.data.address.street2)
			city.change(placeDetailsFetcher.data.address.city)
			state.change(placeDetailsFetcher.data.address.state)
			postalCode.change(placeDetailsFetcher.data.address.postalCode)
			latitude.change(placeDetailsFetcher.data.address.latitude.toString())
			longitude.change(placeDetailsFetcher.data.address.longitude.toString())
			placeId.change(placeDetailsFetcher.data.address.placeId)
			setCountry(placeDetailsFetcher.data.address.country)
		}
	}, [
		addressQuery,
		city,
		country,
		latitude,
		longitude,
		placeDetailsFetcher.data,
		placeId,
		postalCode,
		state,
		street,
		street2,
	])

	return (
		<fieldset {...getFieldsetProps(config)}>
			<Popover open={addressComboboxOpen} onOpenChange={setAddressComboboxOpen}>
				<div>
					<Label>Address</Label>
					<abbr
						title="required"
						className="no-underline text-lg text-primary ml-1"
					>
						*
					</abbr>
				</div>
				<PopoverTrigger
					className={cn(
						INPUT_CLASSNAMES,
						'items-center w-full justify-between mt-2',
						{
							'!text-muted-foreground': !placeId.value && !street.value,
						},
					)}
				>
					{placeId.value && street.value
						? `${street.value}`
						: '123 Main st, New York, NY'}
					<UnfoldMoreIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
				</PopoverTrigger>
				<InputErrorWrapper>
					<ErrorList id={address.street.id} errors={address.street.errors} />
				</InputErrorWrapper>
				<PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-full">
					<Command shouldFilter={false}>
						<CommandInput
							placeholder="Search for an address"
							value={addressQuery}
							onValueChange={newQuery => {
								setAddressQuery(newQuery)
								debouncedOnAddressChange(newQuery)
							}}
						/>
						<CommandList className="w-full">
							<CommandEmpty>
								{addressQuery ? 'No results found.' : 'Search for an address.'}
							</CommandEmpty>
							{addressFetcher.state !== 'idle' ? (
								<CommandGroup>
									<CommandItem
										value="searching"
										onSelect={() => {}}
										disabled
										className="bg-transparent"
									>
										<LoaderCircle className="mx-auto text-primary size-10 animate-spin" />
									</CommandItem>
								</CommandGroup>
							) : (
								<CommandGroup>
									{addressFetcher.data?.predictions?.map(prediction => (
										<CommandItem
											key={prediction.value}
											value={prediction.value}
											onSelect={onSelectValue}
										>
											<Tick02Icon
												className={cn(
													'mr-2 h-4 w-4',
													placeId.value === prediction.value
														? 'opacity-100'
														: 'opacity-0',
												)}
											/>
											{prediction.name}
										</CommandItem>
									))}
								</CommandGroup>
							)}
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>

			<div
				className={cn({
					hidden:
						!placeId.value &&
						!city.value &&
						!state.value &&
						!postalCode.value &&
						!country &&
						!address.street.errors?.length &&
						!address.street2.errors?.length &&
						!address.city.errors?.length &&
						!address.state.errors?.length &&
						!address.postalCode.errors?.length &&
						!address.country.errors?.length,
				})}
			>
				<Field
					inputProps={{
						...getInputProps(address.street2, {type: 'text'}),
						placeholder: 'Apt 123',
						defaultValue: street2.value,
					}}
					labelProps={{
						htmlFor: address.street2.id,
						children: 'Address 2',
						className: 'text-secondary-700',
					}}
					errors={address.street2.errors}
				/>

				<div className="grid grid-cols-2 gap-x-3">
					<Field
						inputProps={{
							...getInputProps(address.city, {type: 'text'}),
							placeholder: 'City',
							defaultValue: city.value,
						}}
						labelProps={{
							htmlFor: address.city.id,
							children: 'City',
							className: 'text-secondary-700',
						}}
						errors={address.city.errors}
					/>

					<Field
						inputProps={{
							...getInputProps(address.state, {type: 'text'}),
							placeholder: 'State',
							defaultValue: state.value,
						}}
						labelProps={{
							htmlFor: address.state.id,
							children: 'State',
							className: 'text-secondary-700',
						}}
						errors={address.state.errors}
					/>
				</div>

				<div className="grid grid-cols-2 gap-x-3">
					<Field
						inputProps={{
							...getInputProps(address.postalCode, {type: 'text'}),
							placeholder: 'Postal Code',
							defaultValue: postalCode.value,
						}}
						labelProps={{
							htmlFor: address.postalCode.id,
							children: 'Postal Code',
							className: 'text-secondary-700',
						}}
						errors={address.postalCode.errors}
					/>

					<ComboboxField
						inputProps={{
							...getInputProps(address.country, {type: 'text'}),
							placeholder: 'Country',
							defaultValue: country,
						}}
						labelProps={{
							htmlFor: address.country.id,
							children: 'Country',
						}}
						errors={address.country.errors}
						records={countries}
						comboBoxProps={{
							onChange(value) {
								if (value) {
									setCountry(value.value)
								}
							},
						}}
					/>
				</div>
				<input
					{...getInputProps(address.latitude, {
						type: 'hidden',
						defaultValue: latitude.value,
					})}
				/>
				<input
					{...getInputProps(address.longitude, {
						type: 'hidden',
						defaultValue: longitude.value,
					})}
				/>
				<input
					{...getInputProps(address.placeId, {
						type: 'hidden',
						defaultValue: placeId.value,
					})}
				/>
				<input
					{...getInputProps(address.street, {
						type: 'hidden',
						defaultValue: street.value,
					})}
				/>
			</div>
		</fieldset>
	)
}
