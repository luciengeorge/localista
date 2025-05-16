import {
	ComboboxField,
	type ComboboxRecord,
	ErrorList,
	Field,
} from '@/components/forms'
import {InputErrorWrapper} from '@/components/input_error_wrapper'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command'
import {INPUT_CLASSNAMES} from '@/components/ui/input'
import {Label} from '@/components/ui/label'
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogTitle,
	ResponsiveDialogTrigger,
} from '@/components/ui/responsive-dialog'
import {type action as placeDetailsAction} from '@/routes/api+/address+/place'
import {type action as addressAction} from '@/routes/api+/address+/search'
import {formatAddress} from '@/utils/events/events'
import {type AddressSchema} from '@/utils/events/schemas'
import {cn} from '@/utils/misc/misc'
import {
	type FieldMetadata,
	getFieldsetProps,
	getInputProps,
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
import EventAddressWidget from '../event-address-widget'

type useInputControlType = {
	value: string | undefined
	change: React.Dispatch<React.SetStateAction<string | undefined>>
	focus: () => void
	blur: () => void
}

type EventAddressSelectProps = {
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
	addressField: FieldMetadata<z.infer<typeof AddressSchema>>
	addressState: {
		street: useInputControlType
		street2: useInputControlType
		city: useInputControlType
		state: useInputControlType
		postalCode: useInputControlType
		country: useInputControlType
		latitude: useInputControlType
		longitude: useInputControlType
		placeId: useInputControlType
	}
	countries: Array<ComboboxRecord>
}

export function EventAddressSelect({
	event,
	addressState,
	countries,
	addressField,
}: EventAddressSelectProps) {
	const addressFieldset = addressField.getFieldset()
	const [addressQuery, setAddressQuery] = useState('')
	const csrfToken = useAuthenticityToken()
	const [addressComboboxOpen, setAddressComboboxOpen] = useState(false)
	const addressFetcher = useFetcher<typeof addressAction>()
	const placeDetailsFetcher = useFetcher<typeof placeDetailsAction>()
	const {
		street,
		street2,
		city,
		state,
		country,
		postalCode,
		latitude,
		longitude,
		placeId,
	} = addressState

	const addressObject = {
		street: street.value ?? null,
		street2: street2.value ?? null,
		city: city.value ?? null,
		state: state.value ?? null,
		postalCode: postalCode.value ?? null,
		country: country.value ?? null,
		latitude: latitude.value ?? null,
		longitude: longitude.value ?? null,
		placeId: placeId.value ?? null,
	}

	const addressFormatted = street.value
		? formatAddress(addressObject, {street: true})
		: null
	const cityAndCountry =
		city.value && country ? `${city.value}, ${country.value}` : null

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
			country.change(placeDetailsFetcher.data.address.country)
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
		<>
			<input
				{...getInputProps(addressFieldset.street, {type: 'hidden'})}
				value={street.value}
			/>
			<input
				{...getInputProps(addressFieldset.street2, {type: 'hidden'})}
				value={street2.value}
			/>

			<input
				{...getInputProps(addressFieldset.city, {type: 'hidden'})}
				value={city.value}
			/>
			<input
				{...getInputProps(addressFieldset.state, {type: 'hidden'})}
				value={state.value}
			/>
			<input
				{...getInputProps(addressFieldset.postalCode, {type: 'hidden'})}
				value={postalCode.value}
			/>
			<input
				{...getInputProps(addressFieldset.country, {type: 'hidden'})}
				value={country.value}
			/>
			<input
				{...getInputProps(addressFieldset.placeId, {type: 'hidden'})}
				value={placeId.value}
			/>
			<input
				{...getInputProps(addressFieldset.latitude, {type: 'hidden'})}
				value={latitude.value}
			/>
			<input
				{...getInputProps(addressFieldset.longitude, {type: 'hidden'})}
				value={longitude.value}
			/>
			<ResponsiveDialog>
				<ResponsiveDialogTrigger className="p-2 px-4 bg-accent border rounded-lg hover:opacity-75">
					<EventAddressWidget
						addressFormatted={addressFormatted}
						cityAndCountry={cityAndCountry}
						color="#000000"
						bgColor="#FFFFFF"
						noAddressSet={!street.value}
					/>
				</ResponsiveDialogTrigger>
				<ResponsiveDialogContent forceMount={true}>
					<ResponsiveDialogTitle>Change event address</ResponsiveDialogTitle>
					<fieldset {...getFieldsetProps(addressField)}>
						<Popover
							open={addressComboboxOpen}
							onOpenChange={setAddressComboboxOpen}
						>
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
								<ErrorList
									id={addressFieldset.street.id}
									errors={addressFieldset.street.errors}
								/>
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
											{addressQuery
												? 'No results found.'
												: 'Search for an addressFieldset.'}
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
									!addressFieldset.street.errors?.length &&
									!addressFieldset.street2.errors?.length &&
									!addressFieldset.city.errors?.length &&
									!addressFieldset.state.errors?.length &&
									!addressFieldset.postalCode.errors?.length &&
									!addressFieldset.country.errors?.length,
							})}
						>
							<Field
								inputProps={{
									value: street2.value,
									onChange: event => {
										street2.change(event.target.value)
									},
									placeholder: 'Apt 123',
									defaultValue: street2.value,
								}}
								labelProps={{
									htmlFor: addressFieldset.street2.id,
									children: 'Address 2',
									className: 'text-accent-foreground',
								}}
								errors={addressFieldset.street2.errors}
							/>

							<div className="grid grid-cols-2 gap-x-3">
								<Field
									inputProps={{
										value: city.value,
										onChange: event => {
											city.change(event.target.value)
										},
										placeholder: 'City',
										defaultValue: city.value,
									}}
									labelProps={{
										htmlFor: addressFieldset.city.id,
										children: 'City',
										className: 'text-accent-foreground',
									}}
									errors={addressFieldset.city.errors}
								/>

								<Field
									inputProps={{
										value: state.value,
										onChange: event => {
											state.change(event.target.value)
										},
										placeholder: 'State',
										defaultValue: state.value,
									}}
									labelProps={{
										htmlFor: addressFieldset.state.id,
										children: 'State',
										className: 'text-accent-foreground',
									}}
									errors={addressFieldset.state.errors}
								/>
							</div>

							<div className="grid grid-cols-2 gap-x-3">
								<Field
									inputProps={{
										value: postalCode.value,
										onChange: event => {
											postalCode.change(event.target.value)
										},
										placeholder: 'Postal Code',
										defaultValue: postalCode.value,
									}}
									labelProps={{
										htmlFor: addressFieldset.postalCode.id,
										children: 'Postal Code',
										className: 'text-accent-foreground',
									}}
									errors={addressFieldset.postalCode.errors}
								/>

								<ComboboxField
									inputProps={{
										value: country.value,
										onChange: event => {
											country.change(event.target.value)
										},
										placeholder: 'Country',
										defaultValue: country.value,
									}}
									labelProps={{
										htmlFor: addressFieldset.country.id,
										children: 'Country',
									}}
									errors={addressFieldset.country.errors}
									records={countries}
									comboBoxProps={{
										onChange(value) {
											if (value) {
												addressState.country.change(value.value)
											}
										},
									}}
								/>
							</div>
						</div>
					</fieldset>
				</ResponsiveDialogContent>
			</ResponsiveDialog>
		</>
	)
}
