import TickMarkIcon from "@/components/icons/tick-mark-icon";
import {
	ComboboxField,
	type ComboboxRecord,
	ErrorList,
	Field,
} from '@/components/forms'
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
import {cn} from '@/utils/misc/misc'
import {Alert01Icon, UnfoldMoreIcon} from '@hugeicons/react'
import {
	type Address,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {LoaderCircle} from 'lucide-react'
import pluralize from 'pluralize'
import {useCallback, useEffect, useState} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {type useInputControlType} from '.'
import {Button} from '../../ui/button'
import EventAddressWidget from '../event-address-widget'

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
	addressControl: {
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
	addressErrors: {
		street?: string[]
		street2?: string[]
		city?: string[]
		state?: string[]
		postalCode?: string[]
		country?: string[]
		latitude?: string[]
		longitude?: string[]
		placeId?: string[]
	}
	countries: Array<ComboboxRecord>
}

export function EventAddressSelect({
	event,
	addressControl,
	addressErrors,
	countries,
}: EventAddressSelectProps) {
	const csrfToken = useAuthenticityToken()
	const addressFetcher = useFetcher<typeof addressAction>()
	const placeDetailsFetcher = useFetcher<typeof placeDetailsAction>()
	const [addressQuery, setAddressQuery] = useState('')
	const [addressComboboxOpen, setAddressComboboxOpen] = useState(false)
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
	} = addressControl

	const aggregatedErrors = Object.values(addressErrors).reduce(
		(acc, errors) => acc.concat(errors || []),
		[],
	)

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

	function clearAddress() {
		street.change('')
		street2.change('')
		city.change('')
		state.change('')
		postalCode.change('')
		country.change('')
		latitude.change('')
		longitude.change('')
		placeId.change('')
	}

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
		<ResponsiveDialog>
			<ResponsiveDialogTrigger
				className={cn('p-2 px-4 bg-accent border rounded-lg hover:opacity-75', {
					'border-red-500': aggregatedErrors.length > 0,
				})}
			>
				<>
					<EventAddressWidget
						addressFormatted={addressFormatted}
						cityAndCountry={cityAndCountry}
						color="#000000"
						bgColor="#FFFFFF"
						noAddressSet={!street.value}
					/>
					{aggregatedErrors.length > 0 ? (
						<p className="flex items-center gap-x-2 text-left text-destructive font-medium text-xs">
							<Alert01Icon className="size-4" />
							{aggregatedErrors.length}{' '}
							{pluralize('error', aggregatedErrors.length)}
						</p>
					) : null}
				</>
			</ResponsiveDialogTrigger>
			<ResponsiveDialogContent>
				<ResponsiveDialogTitle>Change event address</ResponsiveDialogTitle>
				<Popover
					open={addressComboboxOpen}
					onOpenChange={setAddressComboboxOpen}
				>
					<div>
						<Label>Address</Label>
					</div>
					<PopoverTrigger
						className={cn(
							INPUT_CLASSNAMES,
							'items-center w-full justify-between',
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
					{addressErrors.street ? (
						<ErrorList errors={addressErrors.street} />
					) : null}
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
												<TickMarkIcon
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
							!addressErrors.street?.length &&
							!addressErrors.street2?.length &&
							!addressErrors.city?.length &&
							!addressErrors.state?.length &&
							!addressErrors.postalCode?.length &&
							!addressErrors.country?.length,
					})}
				>
					<Field
						inputProps={{
							name: 'street2',
							value: street2.value,
							onChange: event => {
								street2.change(event.target.value)
							},
							placeholder: 'Apt 123',
						}}
						labelProps={{
							htmlFor: 'street2',
							children: 'Address 2',
							className: 'text-accent-foreground',
						}}
						errors={addressErrors.street2}
					/>

					<div className="grid grid-cols-2 gap-x-3">
						<Field
							inputProps={{
								name: 'city',
								value: city.value,
								onChange: event => {
									city.change(event.target.value)
								},
								placeholder: 'City',
							}}
							labelProps={{
								htmlFor: 'city',
								children: 'City',
								className: 'text-accent-foreground',
							}}
							errors={addressErrors.city}
						/>

						<Field
							inputProps={{
								name: 'state',
								value: state.value,
								onChange: event => {
									state.change(event.target.value)
								},
								placeholder: 'State',
							}}
							labelProps={{
								htmlFor: 'state',
								children: 'State',
								className: 'text-accent-foreground',
							}}
							errors={addressErrors.state}
						/>
					</div>

					<div className="grid grid-cols-2 gap-x-3">
						<Field
							inputProps={{
								name: 'postalCode',
								value: postalCode.value,
								onChange: event => {
									postalCode.change(event.target.value)
								},
								placeholder: 'Postal Code',
							}}
							labelProps={{
								htmlFor: 'postalCode',
								children: 'Postal Code',
								className: 'text-accent-foreground',
							}}
							errors={addressErrors.postalCode}
						/>

						<ComboboxField
							inputProps={{
								name: 'country',
								value: country.value,
								onChange: event => {
									country.change(event.target.value)
								},
								placeholder: 'Country',
							}}
							labelProps={{
								htmlFor: 'country',
								children: 'Country',
							}}
							errors={addressErrors.country}
							records={countries}
							comboBoxProps={{
								onChange(value) {
									if (value) {
										addressControl.country.change(value.value)
									}
								},
							}}
						/>
					</div>

					<div className="flex justify-end">
						<Button
							type="button"
							variant="ghost"
							onClick={clearAddress}
							className="mt-2 text-destructive-400 hover:opacity-85"
						>
							Clear Address
						</Button>
					</div>
				</div>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
