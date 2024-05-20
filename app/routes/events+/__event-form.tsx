import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import '@placekit/autocomplete-js/dist/placekit-autocomplete.css'
import {usePlaceKit} from '@placekit/autocomplete-react'
import {
	AddressType,
	AddressableType,
	type Address,
	type Event,
} from '@prisma/client'
import {
	json,
	type ActionFunctionArgs,
	type SerializeFrom,
} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import clsx from 'clsx'
import {format, isAfter} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import moment from 'moment-timezone'
import {useCallback, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {
	CheckboxField,
	ComboboxField,
	Field,
	TextareaField,
	type ComboboxRecord,
} from '~/components/forms.tsx'
import {Spinner} from '~/components/spinner.tsx'
import {SubmitButton} from '~/components/submit_button.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {useIsPending} from '~/utils/misc.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

const AddressSchema = z.object({
	street: z.string({message: 'Please enter an address'}),
	street2: z.string().optional(),
	city: z.string(),
	state: z.string(),
	postalCode: z.string(),
	country: z.string(),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
})

const EventSchema = z.object({
	id: z.string().optional(),
	title: z.string({message: 'Please enter a title'}),
	description: z.string({message: 'An event without description? No way!'}),
	startDate: z
		.date({message: 'Start date must be a valid date'})
		.refine(date => new Date() < date, {
			message: 'Start date must be in the future',
		}),
	endDate: z
		.date({message: 'End date must be a valid date'})
		.refine(date => new Date() < date, {
			message: 'End date must be in the future',
		}),
	timezone: z.string({message: 'Please select a timezone'}),
	address: AddressSchema,
	capacity: z
		.number()
		.gt(0, {message: 'Capacity must be greater than 0'})
		.int({message: 'Capacity must be a whole number'})
		.optional(),
	publicGuestList: z.boolean().optional(),
	guestListApproval: z.boolean().optional(),
	additionalLink: z.string().url().optional(),
	submit: z.enum(['submit', 'draft']),
})

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	await requireUser(request)
	const client = await requireClient(request)

	const formData = await request.formData()

	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: EventSchema.transform((data, ctx) => {
			console.log(data)
			const timezones = moment.tz.names()
			if (!timezones.includes(data.timezone)) {
				ctx.addIssue({
					path: ['timezone'],
					code: z.ZodIssueCode.custom,
					message: 'Invalid timezone',
				})
				return z.NEVER
			}
			if (isAfter(data.startDate, data.endDate)) {
				ctx.addIssue({
					path: ['endDate'],
					code: z.ZodIssueCode.custom,
					message: 'End time must be after start time',
				})
				return z.NEVER
			}

			const startDateUtc = fromZonedTime(data.startDate, data.timezone)
			const endDateUtc = fromZonedTime(data.endDate, data.timezone)
			return {
				...data,
				startDate: startDateUtc,
				endDate: endDateUtc,
				clientId: client.id,
				draft: data.submit === EventSchema.shape.submit.Values.draft,
			}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {submit, address, ...eventData} = submission.value

	const event = await prisma.event.upsert({
		where: {id: eventData?.id ?? '__new_event__'},
		create: eventData,
		update: eventData,
		select: {
			id: true,
			title: true,
			startDate: true,
			timezone: true,
			draft: true,
			addresses: {select: {id: true}},
		},
	})
	await prisma.address.upsert({
		where: {id: event.addresses[0]?.id ?? '__new_address__'},
		create: {
			...address,
			addressableId: event.id,
			addressableType: AddressableType.EVENT,
			type: AddressType.EVENT,
		},
		update: address,
	})

	const startDate = format(
		toZonedTime(event.startDate, event.timezone),
		"EEEE, MMMM do, yyyy 'at' h:mm a",
	)

	return await redirectWithToast('/events', {
		title: `Your event was successfully ${event.draft ? 'saved for later' : eventData.id ? 'updated' : 'created'}!`,
		description: `${event.title} will happen on ${startDate}`,
	})
})

export function EventForm({
	event,
	localTimezone,
	currentDate,
	dateInOneHour,
	timezones,
	countries,
	placeKitApiKey,
}: {
	event?: SerializeFrom<
		Omit<Event, 'createdAt' | 'updatedAt' | 'clientId'> & {
			address: Pick<
				Address,
				'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
			>
		}
	>
	localTimezone: string
	currentDate: string
	dateInOneHour: string
	timezones: Array<ComboboxRecord>
	countries: Array<ComboboxRecord>
	placeKitApiKey: string
}) {
	const actionData = useActionData<typeof action>()
	const defaultStartDate = event
		? format(toZonedTime(event.startDate, event.timezone), "yyyy-MM-dd'T'HH:mm")
		: currentDate.slice(0, 16)
	const defaultEndDate = event
		? format(toZonedTime(event.endDate, event.timezone), "yyyy-MM-dd'T'HH:mm")
		: dateInOneHour.slice(0, 16)
	const [addressState, setAddressState] = useState<
		z.infer<typeof AddressSchema>
	>({
		street: '',
		street2: '',
		city: '',
		state: '',
		postalCode: '',
		country: '',
		latitude: undefined,
		longitude: undefined,
	})
	const [form, fields] = useForm({
		constraint: getZodConstraint(EventSchema),
		lastResult: actionData?.result,
		defaultValue: {
			startDate: defaultStartDate,
			endDate: defaultEndDate,
			timezone: event?.timezone ?? localTimezone,
			...(event ? event : {}),
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventSchema})
		},
	})
	const address = fields.address.getFieldset()
	const isPending = useIsPending()
	const {target, client} = usePlaceKit(placeKitApiKey)
	client?.on('pick', (_value, item, _index) => {
		setAddressState({
			street: item.name,
			street2: '',
			city: item.county ?? item.city,
			state: item.county,
			postalCode: item.zipcode[0],
			country: item.country,
			latitude: item.lat,
			longitude: item.lng,
		})
	})

	const updateValue = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
		setAddressState(prev => ({
			...prev,
			[e.target.name.split('.')[1]]: e.target.value,
		}))
	}, [])

	return (
		<Form method="POST" {...getFormProps(form)}>
			<div>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				{event?.id ? <input type="hidden" name="id" value={event.id} /> : null}
				<div className="grid grid-cols-2 gap-x-3">
					<div>
						<Field
							inputProps={{
								...getInputProps(fields.title, {type: 'text'}),
								placeholder: 'Event title',
							}}
							labelProps={{
								htmlFor: fields.title.id,
								children: 'Title',
								className: 'text-secondary-700',
							}}
							errors={fields.title.errors}
						/>
						<div className="grid grid-cols-2 gap-x-3">
							<Field
								inputProps={{
									...getInputProps(fields.startDate, {
										type: 'datetime-local',
										timezones: localTimezone,
									}),
									step: 300,
									min: currentDate.slice(0, 16),
									defaultValue: defaultStartDate,
								}}
								labelProps={{
									htmlFor: fields.startDate.id,
									children: 'Starts At',
									className: 'text-secondary-700',
								}}
								errors={fields.startDate.errors}
							/>

							<Field
								inputProps={{
									...getInputProps(fields.endDate, {
										type: 'datetime-local',
									}),
									step: 300,
									min: currentDate.slice(0, 16),
									defaultValue: defaultEndDate,
								}}
								labelProps={{
									htmlFor: fields.endDate.id,
									children: 'Ends At',
									className: 'text-secondary-700',
								}}
								errors={fields.endDate.errors}
							/>
						</div>
						<ComboboxField
							inputProps={{
								...getInputProps(fields.timezone, {type: 'text'}),
							}}
							labelProps={{htmlFor: fields.timezone.id, children: 'Timezone'}}
							errors={fields.timezone.errors}
							records={timezones}
						/>

						<Field
							inputProps={{
								...getInputProps(address.street, {type: 'text'}),
								autoComplete: 'street-address',
								placeholder: '123 Main st, New York, NY',
							}}
							ref={target}
							labelProps={{htmlFor: fields.address.id, children: 'Address'}}
							errors={fields.address.errors}
						/>

						<div
							className={clsx({
								hidden:
									!addressState.street &&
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
									value: addressState.street2,
									onChange: updateValue,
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
										value: addressState.city,
										onChange: updateValue,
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
										value: addressState.state,
										onChange: updateValue,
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
										value: addressState.postalCode,
										onChange: updateValue,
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
										value: addressState.country,
										onChange: updateValue,
									}}
									labelProps={{
										htmlFor: address.country.id,
										children: 'Country',
									}}
									errors={address.country.errors}
									records={countries}
								/>
							</div>
							<input
								{...getInputProps(address.latitude, {
									type: 'hidden',
								})}
								value={addressState.latitude}
								onChange={updateValue}
							/>
							<input
								{...getInputProps(address.longitude, {
									type: 'hidden',
								})}
								value={addressState.longitude}
								onChange={updateValue}
							/>
						</div>

						<Field
							inputProps={{
								...getInputProps(fields.capacity, {type: 'number'}),
								placeholder: 'Maximum capacity',
							}}
							labelProps={{
								htmlFor: fields.capacity.id,
								children: 'Capacity',
								className: 'text-secondary-700',
							}}
							errors={fields.capacity.errors}
						/>

						<TextareaField
							textareaProps={{
								...getTextareaProps(fields.description),
								className: 'resize-none',
								placeholder: 'Tell us more about your event...',
							}}
							labelProps={{
								htmlFor: fields.description.id,
								children: 'Description',
								className: 'text-secondary-700',
							}}
							errors={fields.description.errors}
						/>
					</div>
					<div>
						<div className="min-h-[104px]">
							<h4 className="text-secondary-900 mb-4">Guest List Approval</h4>
							<CheckboxField
								buttonProps={{
									...getInputProps(fields.guestListApproval, {
										type: 'checkbox',
									}),
								}}
								labelProps={{
									htmlFor: fields.guestListApproval.id,
									children:
										'Guests will have to be accepted by you before getting added to the guest list.',
								}}
								errors={fields.guestListApproval.errors}
								wrapper={{className: 'flex-row-reverse justify-between'}}
								errorsClassName="min-h-[32px]"
							/>
						</div>
						<div className="min-h-[104px]">
							<h4 className="text-secondary-900 mb-4">Guest List Display</h4>
							<CheckboxField
								buttonProps={{
									...getInputProps(fields.publicGuestList, {
										type: 'checkbox',
									}),
								}}
								labelProps={{
									htmlFor: fields.publicGuestList.id,
									children: "Allow users to see who's attending the event.",
								}}
								errors={fields.publicGuestList.errors}
								wrapper={{className: 'flex-row-reverse justify-between'}}
								errorsClassName="min-h-[32px]"
							/>
						</div>

						<Field
							inputProps={{
								...getInputProps(fields.additionalLink, {type: 'text'}),
								placeholder: 'https://example.com',
							}}
							labelProps={{
								htmlFor: fields.additionalLink.id,
								children: 'Additional Link',
								className: 'text-secondary-700',
							}}
						/>
					</div>
				</div>
			</div>

			<div className="flex flex-row-reverse justify-start gap-3">
				<SubmitButton
					type="submit"
					className="flex gap-3"
					value="submit"
					name="submit"
					disabled={isPending}
					variant={
						Boolean(form.errors?.length) ||
						Boolean(fields.title.errors?.length) ||
						Boolean(fields.startDate.errors?.length) ||
						Boolean(fields.endDate.errors?.length) ||
						Boolean(fields.description.errors?.length) ||
						Boolean(fields.address.errors?.length) ||
						Boolean(fields.capacity.errors?.length) ||
						Boolean(fields.guestListApproval.errors?.length) ||
						Boolean(fields.publicGuestList.errors?.length)
							? 'destructive'
							: 'default'
					}
				>
					<span className="flex gap-2 items-center justify-center">Next</span>
					<Spinner active={isPending} />
				</SubmitButton>
				<SubmitButton
					className="bg-background text-primary border-2 border-primary hover:bg-background hover:text-primary-700 hover:border-primary-700"
					type="submit"
					value="draft"
					name="submit"
					disabled={isPending}
				>
					<span className="flex gap-2 items-center justify-center">
						Save for later
					</span>
					<Spinner active={isPending} />
				</SubmitButton>
			</div>
		</Form>
	)
}
