import {
	getFieldsetProps,
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {TZDate} from '@date-fns/tz'
import {
	Cancel01Icon,
	Globe02Icon,
	InformationCircleIcon,
	PencilEdit01Icon,
	Tick02Icon,
	UnfoldMoreIcon,
	Upload04Icon,
} from '@hugeicons/react'
import {parseFormData} from '@mjackson/form-data-parser'
import {
	ContactCoreField,
	EventType,
	FieldType,
	ViewFieldType,
	type Address,
	type Event,
	type EventImage,
	type EventImageVariant,
	type Prisma,
	type PrismaClient,
} from '@prisma/client'
import {type DefaultArgs} from '@prisma/client/runtime/library'
import {format, isAfter} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import DomPurify from 'isomorphic-dompurify'
import moment from 'moment-timezone'
import {useCallback, useEffect, useState} from 'react'
import {Link, data, useActionData, useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useSpinDelay} from 'spin-delay'
import {useDebouncedCallback} from 'use-debounce'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {
	CalendarField,
	ComboboxField,
	ErrorList,
	Field,
	Form,
	TipTapEditorField,
	type ComboboxRecord,
	type InputControlFieldProps,
} from '~/components/forms.tsx'
import {LocalistaEnvelope} from '~/components/icons/localista-envelope'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Spinner} from '~/components/spinner.tsx'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button.tsx'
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
import {RadioGroup, RadioGroupItem} from '~/components/ui/radio-group'
import {Switch} from '~/components/ui/switch'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useIsPending} from '~/hooks/use-is-pending'
import {type action as placeDetailsAction} from '~/routes/api+/address+/place'
import {type action as addressAction} from '~/routes/api+/address+/search'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {requireUser} from '~/utils/auth/auth.server'
import {validateCSRF} from '~/utils/cookies/csrf.server.ts'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server'
import {initializeDate, preserveTime} from '~/utils/date-time/timepicker'
import {MAX_FILE_SIZE, sanitizeFilename} from '~/utils/media/media'
import {createMemoryUploadHandler} from '~/utils/media/upload.server'
import {cn} from '~/utils/misc/misc'
import {uploadToCloudflare} from '~/utils/providers/cloudflare.server'
import {checkHoneypot} from '~/utils/web-http/honeypot.server'
import {type Route} from './+types/new'

export const DATE_FORMAT = "yyyy-MM-dd'T'HH:mm"

export const ImageFieldsetSchema = z.object({
	id: z.string().optional(),
	file: z
		.instanceof(File)
		.optional()
		.refine(file => {
			return !file || file.size <= MAX_FILE_SIZE
		}, 'File size must be less than 5MB'),
})

const AddressSchema = z.object({
	placeId: z.string(),
	street: z.string({message: 'Please enter a street address'}),
	street2: z.string().optional(),
	city: z.string({message: 'Please enter a city'}),
	state: z.string({message: 'Please enter a state'}),
	postalCode: z.string({message: 'Please enter a postal code'}),
	country: z.string({message: 'Please select a country'}),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
})

export const SubmitSchema = z.enum(['submit', 'draft'])

export const EventFormSchema = z
	.object({
		title: z.string({message: 'Please enter a title'}),
		type: z.union([
			z.literal(EventType.OWNED),
			z.literal(EventType.THIRD_PARTY),
		]),
		description: z.string().optional(),
		startDate: z
			.string({message: 'Start date must be a valid date'})
			.datetime({offset: true}),
		endDate: z
			.string({message: 'End date must be a valid date'})
			.datetime({offset: true}),
		timezone: z.string({message: 'Please select a timezone'}),
		address: AddressSchema,
		capacity: z
			.number()
			.gt(0, {message: 'Capacity must be greater than 0'})
			.int({message: 'Capacity must be a whole number'})
			.optional(),
		image: ImageFieldsetSchema,
		externalLandingPageUrl: z.string().url().optional(),
		waitlistEnabled: z
			.string()
			.pipe(z.enum(['true', 'false']))
			.default('false')
			.transform(value => value === 'true'),
		submit: SubmitSchema,
	})
	.superRefine((data, ctx) => {
		if (isAfter(data.startDate, data.endDate)) {
			ctx.addIssue({
				path: ['endDate'],
				code: z.ZodIssueCode.custom,
				message: 'End date must be after start date',
			})
			return z.NEVER
		}
	})

export const action = serverOnly$(async function ({
	request,
	params,
}: Route.ActionArgs) {
	const {client, user} = await requireUser(request)
	const eventId = params.id

	const formData = await parseFormData(
		request,
		createMemoryUploadHandler({
			maxPartSize: MAX_FILE_SIZE,
		}),
	)

	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: EventFormSchema.transform(async (data, ctx) => {
			const timezones = moment.tz.names()
			const capacity = data.capacity || null
			if (!timezones.includes(data.timezone)) {
				ctx.addIssue({
					path: ['timezone'],
					code: z.ZodIssueCode.custom,
					message: 'Invalid timezone',
				})
				return z.NEVER
			}
			if (!eventId && isAfter(new Date(), data.startDate)) {
				ctx.addIssue({
					path: ['startDate'],
					code: z.ZodIssueCode.custom,
					message: 'Start date must be in the future',
				})
				return z.NEVER
			}

			if (!eventId && isAfter(new Date(), data.endDate)) {
				ctx.addIssue({
					path: ['endDate'],
					code: z.ZodIssueCode.custom,
					message: 'End date must be in the future',
				})
				return z.NEVER
			}
			const startDateTz = new TZDate(data.startDate, data.timezone)
			const endDateTz = new TZDate(data.endDate, data.timezone)
			const startDateUtc = new Date(startDateTz.toUTCString())
			const endDateUtc = new Date(endDateTz.toUTCString())

			const file = data.image.file
			let imageData
			if (file && file.size > 0) {
				try {
					const formData = new FormData()
					formData.append('file', file)
					const result = await uploadToCloudflare(formData)
					if (!result.success) {
						ctx.addIssue({
							path: ['image', 'file'],
							code: z.ZodIssueCode.custom,
							message: 'Failed to upload image',
						})
						return z.NEVER
					}
					if (!result.data.success && result.data.errors) {
						ctx.addIssue({
							path: ['image', 'file'],
							code: z.ZodIssueCode.custom,
							message:
								result.data.errors[0]?.message ?? 'Failed to upload image',
						})
						return z.NEVER
					}
					imageData = result.data.result
					if (data.image.id) {
						const imageToDelete = await prisma.eventImage.findUnique({
							where: {id: data.image.id},
							select: {cloudflareId: true},
						})
						await deleteCloudflareImageTask.trigger({
							cloudflareImageId: imageToDelete?.cloudflareId,
						})
					}
				} catch (error) {
					ctx.addIssue({
						path: ['image', 'file'],
						code: z.ZodIssueCode.custom,
						message: 'Failed to upload image',
					})
					return z.NEVER
				}
			}

			const {waitlistEnabled, ...rest} = data

			return {
				...rest,
				id: eventId || '__new_event__',
				title: data.title.trim(),
				startDate: startDateUtc,
				endDate: endDateUtc,
				clientId: client.id,
				draft: data.submit === SubmitSchema.Values.draft,
				waitlistEnabledAt: waitlistEnabled ? new Date() : null,
				capacity,
				description: data.description
					? DomPurify.sanitize(data.description, {
							ADD_ATTR: ['target'],
						})
					: undefined,
				address: {
					...data.address,
				},
				userId: user.id,
				image: imageData
					? {
							...imageData,
							id: data.image.id,
							cloudflareId: imageData.id,
							uploadedAt: imageData?.uploaded
								? new Date(imageData?.uploaded)
								: new Date(),
							variants:
								imageData?.variants.map(variant => ({
									url: variant,
								})) ?? [],
						}
					: undefined,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {
		id,
		submit: _submit,
		address,
		image,
		userId,
		clientId,
		...eventData
	} = submission.value

	const createMode = id == '__new_event__'

	const imageData = image
		? {
				filename: image.filename,
				cloudflareId: image.cloudflareId,
				uploadedAt: image.uploadedAt,
				requiredSignedURLs: image.requireSignedURLs ?? false,
				variants: {
					create: image.variants,
				},
			}
		: undefined

	async function createRegistrationForm(
		tx: Omit<
			PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>,
			'$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
		>,
		eventId: string,
	) {
		const form = await tx.registrationForm.create({
			data: {
				eventId: eventId,
				isInitial: true,
			},
		})

		const step = await tx.formStep.create({
			data: {
				formId: form.id,
				title: 'Are you going?',
				number: 1,
			},
		})

		const formFields: {
			stepId: string
			order: number
			type: FieldType
			name: string
			label: string
			required?: boolean
			labelHidden?: boolean
			data?: string
			placeholder?: string
			base?: boolean
		}[] = [
			{
				stepId: step.id,
				order: 1,
				type: FieldType.CONTACT,
				name: 'email',
				label: 'Email',
				base: true,
			},
			{
				stepId: step.id,
				order: 2,
				type: FieldType.CONTACT,
				name: 'firstName',
				label: 'First Name',
				base: true,
			},
			{
				stepId: step.id,
				order: 3,
				type: FieldType.CONTACT,
				name: 'lastName',
				label: 'Last Name',
				base: true,
			},
			{
				stepId: step.id,
				order: 4,
				type: FieldType.RSVP,
				name: 'rsvp',
				label: 'RSVP',
				base: true,
			},
		]

		for (const field of formFields) {
			await tx.formField.create({data: field})
		}
	}

	type EventData = typeof eventData
	const upsertEventWithForm = async (eventData: EventData) => {
		const event = await prisma.$transaction(async tx => {
			const latestEvent = await tx.event.upsert({
				where: {id, clientId: client.id},
				create: {
					...eventData,
					clientId,
					userId,
					image: {
						create: imageData,
					},
					address: {
						create: address,
					},
				},
				update: {
					...eventData,
					image: {
						...(image?.id ? {delete: {id: image.id}} : {}),
						create: imageData,
					},
					address: {
						update: address,
					},
				},
				select: {
					id: true,
					title: true,
					startDate: true,
					timezone: true,
					draft: true,
					form: true,
				},
			})

			if (latestEvent && !latestEvent.form) {
				await createRegistrationForm(tx, latestEvent.id)
			}

			return latestEvent
		})

		return event
	}

	async function createDefaultMiniGuestForm(eventId: string) {
		const form = await prisma.miniGuestForm.create({
			data: {
				eventId,
				title: 'Event Form',
			},
		})

		for (const coreType of [ContactCoreField.EMAIL, ContactCoreField.PHONE]) {
			await prisma.miniGuestFormField.create({
				data: {
					formId: form.id,
					fieldType: ViewFieldType.CORE,
					coreField: coreType,
				},
			})
		}
	}

	const event = await upsertEventWithForm(eventData)
	if (createMode) {
		await createDefaultMiniGuestForm(event.id)
	}

	const startDate = format(
		toZonedTime(event.startDate, event.timezone),
		"EEEE, MMMM do, yyyy 'at' h:mm a",
	)

	return await redirectWithToast(`/events/${event.id}`, {
		title: `Your event was successfully ${event.draft ? 'saved as draft' : createMode ? 'created' : 'updated'}!`,
		description: `${event.title} will happen on ${startDate}`,
	})
})

export function EventForm({
	event,
	localTimezone,
	timezones,
	countries,
	referrerRoute,
}: {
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
		> | null
		image:
			| (Pick<EventImage, 'id'> & {
					variants: Array<Pick<EventImageVariant, 'url'>>
			  })
			| null
	}
	localTimezone: string
	timezones: Array<ComboboxRecord>
	countries: Array<ComboboxRecord>
	referrerRoute: string
}) {
	const [open, setOpen] = useState(false)
	const actionData = useActionData<typeof action>()
	const csrfToken = useAuthenticityToken()
	const initialTimezone = event?.timezone || localTimezone
	const defaultStartDate = initializeDate(
		event?.startDate,
		initialTimezone,
		true,
	)

	const defaultEndDate = initializeDate(event?.endDate, initialTimezone, false)
	const addressFetcher = useFetcher<typeof addressAction>()
	const placeDetailsFetcher = useFetcher<typeof placeDetailsAction>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(EventFormSchema),
		lastResult: actionData?.result,
		defaultValue: {
			...(event ? event : {}),
			type: event?.type || EventType.OWNED,
			startDate: defaultStartDate
				? fromZonedTime(defaultStartDate, initialTimezone).toISOString()
				: null,
			endDate: defaultEndDate
				? fromZonedTime(defaultEndDate, initialTimezone).toISOString()
				: null,
			timezone: initialTimezone,
			description: event?.description,
			image: event?.image,
			address: event?.address,
			waitlistEnabled: (!!event?.waitlistEnabledAt).toString(),
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventFormSchema})
		},
	})

	const type = useInputControl(fields.type)
	const waitlistEnabled = useInputControl(fields.waitlistEnabled)
	const startDate = useInputControl(fields.startDate)
	const endDate = useInputControl(fields.endDate)
	const description = useInputControl(fields.description)
	const address = fields.address.getFieldset()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const street = useInputControl(address.street)
	const street2 = useInputControl(address.street2)
	const city = useInputControl(address.city)
	const state = useInputControl(address.state)
	const postalCode = useInputControl(address.postalCode)
	const latitude = useInputControl(address.latitude)
	const longitude = useInputControl(address.longitude)
	const placeId = useInputControl(address.placeId)
	const timezoneField = useInputControl(fields.timezone)
	const [country, setCountry] = useState(address.country.value)
	const [timezone, setTimezone] = useState(initialTimezone)

	const imageField = fields.image.getFieldset()
	const existingImage = Boolean(imageField.id.initialValue)
	const [previewImage, setPreviewImage] = useState<string | null>(
		event?.image?.variants?.[0]?.url || null,
	)
	const [showDescription, setShowDescription] = useState(true)
	const [showExternalLandingPageUrl, setShowExternalLandingPageUrl] = useState(
		Boolean(event?.externalLandingPageUrl),
	)

	const [addressQuery, setAddressQuery] = useState('')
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
			setOpen(false)
		},
		[csrfToken, placeDetailsFetcher],
	)

	const onSelectedDate = useCallback(
		(
			selectedDate: Date | undefined,
			dateField: InputControlFieldProps<string>,
		) => {
			if (selectedDate) {
				const existingDate = dateField.value
					? new Date(dateField.value)
					: undefined

				const dateWithPreservedTime = preserveTime(
					selectedDate,
					existingDate,
					timezone,
				)
				dateField.change(dateWithPreservedTime?.toISOString())
			} else {
				dateField.change(undefined)
			}
		},
		[timezone],
	)

	useEffect(() => {
		if (
			placeDetailsFetcher.data?.status === 'success' &&
			placeDetailsFetcher.data?.address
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
		<Form
			method="POST"
			{...getFormProps(form)}
			encType="multipart/form-data"
			className="relative"
		>
			<div className="fixed bottom-3 right-3 shadow-sm z-20 flex flex-row-reverse justify-start items-center gap-2 p-2 bg-accent border rounded-md">
				<Button
					type="submit"
					value="submit"
					name="submit"
					disabled={isPending}
					variant={
						Boolean(form.errors?.length) ||
						Boolean(fields.title.errors?.length) ||
						Boolean(fields.startDate.errors?.length) ||
						Boolean(fields.endDate.errors?.length) ||
						Boolean(fields.description.errors?.length) ||
						Boolean(fields.image.errors?.length) ||
						Boolean(fields.externalLandingPageUrl.errors?.length) ||
						Boolean(address.street.errors?.length) ||
						Boolean(address.street2.errors?.length) ||
						Boolean(address.city.errors?.length) ||
						Boolean(address.state.errors?.length) ||
						Boolean(address.postalCode.errors?.length) ||
						Boolean(address.country.errors?.length) ||
						Boolean(fields.capacity.errors?.length)
							? 'destructive'
							: 'primary'
					}
				>
					<span>Save</span>
					<Spinner active={isLoading} />
				</Button>
				<Button
					variant="default"
					type="submit"
					value="draft"
					name="submit"
					disabled={isPending}
				>
					<span>Save as draft</span>
					<Spinner active={isLoading} />
				</Button>
				<Link
					to={referrerRoute}
					className={cn(
						buttonVariants({variant: 'link'}),
						'gap-1 pr-0 text-gray-500 hover:text-gray-700',
					)}
				>
					Cancel <Cancel01Icon className="size-4" />
				</Link>
			</div>
			<div>
				<button type="submit" className="sr-only" value="submit" name="submit">
					submit
				</button>
				<input
					{...getInputProps(fields.description, {type: 'hidden'})}
					defaultValue={description.value}
				/>
				<input
					{...getInputProps(fields.type, {type: 'hidden'})}
					defaultValue={type.value}
				/>
				<div className="grid grid-cols-1 lg:grid-cols-5 xl:grid-cols-2 gap-x-10">
					<div className="order-2 lg:order-1 lg:col-span-3 xl:col-span-1">
						<Label>Is this an owned or third party event?</Label>
						<RadioGroup
							defaultValue={EventType.OWNED}
							onValueChange={type.change}
							className="flex mt-2"
						>
							<div className="flex items-center space-x-2 group">
								<RadioGroupItem value={EventType.OWNED} id={EventType.OWNED} />
								<Label htmlFor={EventType.OWNED}>Owned</Label>
							</div>
							<div className="flex items-center space-x-2 group">
								<RadioGroupItem
									value={EventType.THIRD_PARTY}
									id={EventType.THIRD_PARTY}
								/>
								<Label htmlFor={EventType.THIRD_PARTY}>Third Party</Label>
							</div>
						</RadioGroup>
						<Field
							inputProps={{
								...getInputProps(fields.title, {type: 'text'}),
								placeholder: 'Event name',
								autoFocus: true,
							}}
							labelProps={{
								htmlFor: fields.title.id,
								children: 'Name',
								className: 'text-secondary-700',
							}}
							errors={fields.title.errors}
						/>
						<div className="bg-accent border p-3 rounded-md">
							<div className="flex w-full">
								<div className="relative flex flex-col items-center justify-around py-3">
									<div className="relative flex size-6 flex-none items-center justify-center bg-accent">
										<div className="size-1.5 rounded-full bg-secondary-100 ring-1 ring-secondary-300" />
									</div>
									<div className="grow flex w-6 justify-center">
										<div className="w-px bg-secondary-200" />
									</div>

									<div className="relative flex size-6 flex-none items-center justify-center bg-accent">
										<div className="size-1.5 rounded-full bg-secondary-100 ring-1 ring-secondary-300" />
									</div>
								</div>
								<div className="grow grid grid-cols-[auto_1fr]">
									<CalendarField
										inputProps={{
											...getInputProps(fields.startDate, {type: 'hidden'}),
											defaultValue: startDate.value,
										}}
										calendarProps={{
											mode: 'single',
											selected: startDate.value
												? toZonedTime(new Date(startDate.value), timezone)
												: toZonedTime(new Date(), timezone),
											onSelect: selectedDate => {
												onSelectedDate(selectedDate, startDate)
											},
											dateField: startDate,
											timezone: timezoneField.value,
										}}
										labelProps={{
											htmlFor: fields.startDate.id,
											children: 'Starts at',
											className: '!shrink-0 flex items-center',
										}}
										wrapperProps={{
											className:
												'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
										}}
									/>

									<CalendarField
										inputProps={{
											...getInputProps(fields.endDate, {type: 'hidden'}),
											defaultValue: endDate.value,
										}}
										calendarProps={{
											mode: 'single',
											selected: endDate.value
												? new TZDate(endDate.value, timezone || 'UTC')
												: undefined,
											onSelect: selectedDate => {
												onSelectedDate(selectedDate, endDate)
											},
											dateField: endDate,
											timezone: timezoneField.value,
										}}
										labelProps={{
											htmlFor: fields.endDate.id,
											children: 'Ends at',
											className: '!shrink-0 flex items-center',
										}}
										wrapperProps={{
											className:
												'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
										}}
									/>
								</div>
							</div>
							<div className="items-start justify-end grow flex">
								<div className="flex items-center justify-end gap-2">
									<Globe02Icon className="size-4 shrink-0" />
									<ComboboxField
										inputProps={{
											...getInputProps(fields.timezone, {type: 'text'}),
											placeholder: 'Select a timezone',
											className: 'bg-accent border-0 shadow-none shrink',
											onChange: event => {
												setTimezone(event.target.value)
											},
											value: timezone,
										}}
										labelProps={{
											htmlFor: fields.timezone.id,
										}}
										records={timezones}
										comboBoxProps={{
											immediate: true,
											onChange: selectedValue => {
												if (Array.isArray(selectedValue)) {
													timezoneField.change(
														selectedValue[0]?.value ?? localTimezone,
													)
													setTimezone(selectedValue[0]?.value ?? localTimezone)
												} else {
													timezoneField.change(
														selectedValue?.value ?? localTimezone,
													)
													setTimezone(selectedValue?.value ?? localTimezone)
												}
											},
										}}
										errorsClassNameWrapper="min-h-0 p-0"
										className="flex items-center"
									/>
								</div>
							</div>
						</div>
						<InputErrorWrapper>
							{fields.startDate.errors ? (
								<ErrorList
									id={fields.startDate.id}
									errors={fields.startDate.errors}
								/>
							) : null}
							{fields.endDate.errors ? (
								<ErrorList
									id={fields.endDate.id}
									errors={fields.endDate.errors}
								/>
							) : null}
						</InputErrorWrapper>

						<fieldset {...getFieldsetProps(fields.address)}>
							<Popover open={open} onOpenChange={setOpen}>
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
										{'!text-muted-foreground': !placeId.value && !street.value},
									)}
								>
									{placeId.value && street.value
										? `${street.value}`
										: '123 Main st, New York, NY'}
									<UnfoldMoreIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
								</PopoverTrigger>
								<InputErrorWrapper>
									<ErrorList
										id={address.street.id}
										errors={address.street.errors}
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
													: 'Search for an address.'}
											</CommandEmpty>
											{addressFetcher.state !== 'idle' ? (
												<CommandGroup>
													<CommandItem
														value="searching"
														onSelect={() => {}}
														disabled
														className="bg-transparent"
													>
														<Spinner
															active
															className="mx-auto text-primary size-10"
														/>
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
										comboBoxProps={{immediate: true}}
									/>
								</div>
								<input
									{...getInputProps(address.latitude, {
										type: 'hidden',
									})}
									defaultValue={latitude.value}
								/>
								<input
									{...getInputProps(address.longitude, {
										type: 'hidden',
									})}
									defaultValue={longitude.value}
								/>
								<input
									{...getInputProps(address.placeId, {
										type: 'hidden',
									})}
									defaultValue={placeId.value}
								/>
								<input
									{...getInputProps(address.street, {
										type: 'hidden',
									})}
									defaultValue={street.value}
								/>
							</div>
						</fieldset>

						<TipTapEditorField
							textareaProps={{
								...getTextareaProps(fields.description),
								defaultValue: description.value,
							}}
							labelProps={{
								htmlFor: fields.description.id,
								children: (
									<div className="flex items-center justify-between">
										Description
										<Switch
											checked={showDescription}
											onCheckedChange={setShowDescription}
										/>
									</div>
								),
								className: 'text-secondary-700',
							}}
							errors={fields.description.errors}
							wrapperClassName={cn('wrapper', {
								'opacity-0': !showDescription,
							})}
							field={description}
						/>
					</div>
					<div className="order-1 lg:order-2 lg:col-span-2 xl:col-span-1">
						<fieldset {...getFieldsetProps(fields.image)}>
							<div className="flex flex-col h-full">
								<div className="w-full h-full">
									<div className="relative w-full h-full sm:mx-auto">
										<label
											htmlFor={fields.image.id}
											className={cn(
												'group absolute w-full md:mx-auto rounded-lg focus-within:!ring-primary',
												{
													'bg-secondary-100 hover:bg-secondary-200 opacity-80 focus-within:opacity-100 hover:opacity-100':
														!previewImage,
													'cursor-pointer focus-within:ring-4': !existingImage,
												},
											)}
										>
											<span className="sr-only">Image</span>
										</label>
										{previewImage ? (
											<div className="relative w-full h-full focus:ring-primary">
												<img
													src={previewImage}
													alt={event?.title ?? 'Event Image'}
													loading="lazy"
													className="w-full h-auto aspect-square md:mx-auto rounded-lg object-contain object-center border"
												/>

												{existingImage ? (
													<div className="pointer-events-none absolute right-3 top-3 rounded-sm bg-background px-2 py-1 text-sm text-secondary-foreground shadow-md">
														<PencilEdit01Icon />
													</div>
												) : (
													<div className="pointer-events-none absolute -right-0.5 -top-0.5 rotate-12 rounded-sm bg-secondary-100 px-2 py-1 text-sm text-secondary-foreground shadow-md">
														new
													</div>
												)}
											</div>
										) : (
											<div className="w-full h-full focus:ring-primary">
												<AspectRatio ratio={16 / 9} className="w-full h-full">
													<div
														className={cn(
															'flex flex-col gap-10 h-full w-full md:w-full md:mx-auto items-center justify-center rounded-lg border text-4xl text-muted-foreground',
															fields.image.errors?.length
																? 'border-destructive-600'
																: 'border-foreground-muted',
														)}
													>
														<LocalistaEnvelope className="size-1/4" />
														<span className="font-heading uppercase text-xl">
															<Upload04Icon className="size-8 inline-block" />{' '}
															Upload your image
														</span>
													</div>
												</AspectRatio>
											</div>
										)}
										{existingImage ? (
											<input
												{...getInputProps(imageField.id, {type: 'hidden'})}
											/>
										) : null}
										<input
											aria-label="Image"
											className="absolute inset-0 z-0 cursor-pointer opacity-0 w-full"
											onChange={event => {
												const file = event.target.files?.[0]

												if (file) {
													const sanitizedFilename = sanitizeFilename(file.name)
													const sanitizedFile = new File(
														[file],
														sanitizedFilename,
														{
															type: file.type,
															lastModified: file.lastModified,
														},
													)

													const dataTransfer = new DataTransfer()
													dataTransfer.items.add(sanitizedFile)
													event.target.files = dataTransfer.files

													const reader = new FileReader()
													reader.onloadend = () => {
														setPreviewImage(reader.result as string)
													}
													reader.readAsDataURL(sanitizedFile)
												} else {
													setPreviewImage(null)
												}
											}}
											accept=".png,.gif,.jpeg,.jpg,.webp,.svg"
											{...getInputProps(imageField.file, {type: 'file'})}
										/>
									</div>
									<InputErrorWrapper>
										<ErrorList
											id={imageField.file.errorId}
											errors={imageField.file.errors}
										/>
									</InputErrorWrapper>
								</div>
							</div>
						</fieldset>
						<Field
							inputProps={{
								...getInputProps(fields.externalLandingPageUrl, {type: 'url'}),
								placeholder: 'https://landing.com',
							}}
							inputWrapperClassName={cn({
								hidden: !showExternalLandingPageUrl,
							})}
							labelProps={{
								htmlFor: fields.externalLandingPageUrl.id,
								children: (
									<div className="flex flex-col">
										<div className="flex items-center justify-between">
											Already got an RSVP page?
											<Switch
												checked={showExternalLandingPageUrl}
												onCheckedChange={setShowExternalLandingPageUrl}
											/>
										</div>
										<span className="text-xs text-muted-foreground font-body !normal-case">
											We'll whip up a snazzy, custom-branded landing page for
											your RSVPs. Got one already? Slide it in here!
										</span>
									</div>
								),
							}}
							errors={fields.externalLandingPageUrl.errors}
						/>
						<div
							className={cn('flex flex-col', {
								'opacity-50': type.value === EventType.THIRD_PARTY,
							})}
						>
							<div className="flex items-center justify-between">
								<Label className="flex items-center gap-1">
									Want to add a waitlist?{' '}
									<Tooltip>
										<TooltipTrigger>
											<InformationCircleIcon className="size-4" />
										</TooltipTrigger>
										<TooltipContent type="warning">
											Third party events do not support waitlists
										</TooltipContent>
									</Tooltip>
								</Label>
								<Switch
									checked={waitlistEnabled.value === 'true'}
									onCheckedChange={value =>
										waitlistEnabled.change(value.toString())
									}
									className="!opacity-100"
									disabled={type.value === EventType.THIRD_PARTY}
								/>
							</div>
							<span className="text-xs text-muted-foreground font-body !normal-case">
								Add a waitlist to your event.
							</span>
						</div>

						<input
							{...getInputProps(fields.waitlistEnabled, {type: 'hidden'})}
							defaultValue={waitlistEnabled.value}
						/>
						<InputErrorWrapper>
							<ErrorList
								id={fields.waitlistEnabled.errorId}
								errors={fields.waitlistEnabled.errors}
							/>
						</InputErrorWrapper>
						<Field
							inputProps={{
								...getInputProps(fields.capacity, {type: 'number'}),
								placeholder: 'Is there a limit to the number of guests?',
							}}
							labelProps={{htmlFor: fields.capacity.id, children: 'Capacity'}}
							errors={fields.capacity.errors}
						/>
					</div>
				</div>
			</div>
		</Form>
	)
}
