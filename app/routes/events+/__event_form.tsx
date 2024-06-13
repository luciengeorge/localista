import {
	getFieldsetProps,
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import '@placekit/autocomplete-js/dist/placekit-autocomplete.css'
import {usePlaceKit} from '@placekit/autocomplete-react'
import {
	AddressType,
	type Address,
	type Event,
	type Image,
	type Question,
	type Variant,
} from '@prisma/client'
import {
	unstable_createMemoryUploadHandler as createMemoryUploadHandler,
	json,
	unstable_parseMultipartFormData as parseMultipartFormData,
	type ActionFunctionArgs,
	type SerializeFrom,
} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import clsx from 'clsx'
import {format, isAfter} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import moment from 'moment-timezone'
import {useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {Button} from '~/components/button.tsx'
import {
	// CheckboxField,
	ComboboxField,
	ErrorList,
	Field,
	TextareaField,
	type ComboboxRecord,
} from '~/components/forms.tsx'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {PencilEditIcon} from '~/components/icons/pencil_edit_icon'
import {PinSolidIcon} from '~/components/icons/pin_solid_icon'
// import {QuestionFieldset} from '~/components/question_fieldset'
import {Spinner} from '~/components/spinner.tsx'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {uploadToCloudflare} from '~/utils/cloudflare.server'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {useIsPending} from '~/utils/misc.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

const MAX_FILE_SIZE = 1024 * 1024 * 5 // 5MB
const DATE_FORMAT = "yyyy-MM-dd'T'HH:mm"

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
	street: z.string({message: 'Please enter a street address'}),
	street2: z.string().optional(),
	city: z.string({message: 'Please enter a city'}),
	state: z.string({message: 'Please enter a state'}),
	postalCode: z.string({message: 'Please enter a postal code'}),
	country: z.string({message: 'Please select a country'}),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
})

export const QuestionFieldsetSchema = z.object({
	id: z.string().optional(),
	question: z.string().optional(),
	required: z.boolean().optional(),
})

export const EventFormSchema = z.object({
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
	// publicGuestList: z.boolean().optional(),
	// guestListApproval: z.boolean().optional(),
	// additionalLink: z.string().url().optional(),
	// questions: z.array(QuestionFieldsetSchema).optional(),
	image: ImageFieldsetSchema,
	submit: z.enum(['submit', 'draft']),
})

// type QuestionFieldset = z.infer<typeof QuestionFieldsetSchema>

// function questionHasId(
// 	question: QuestionFieldset,
// ): question is QuestionFieldset & {id: NonNullable<QuestionFieldset['id']>} {
// 	return question.id != null
// }

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	await requireUser(request)
	const client = await requireClient(request)
	const uploadHandler = createMemoryUploadHandler({maxPartSize: MAX_FILE_SIZE})

	const formData = await parseMultipartFormData(request, uploadHandler)
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = await parseWithZod(formData, {
		schema: EventFormSchema.transform(
			// async ({questions = [], ...data}, ctx) => {
			async (data, ctx) => {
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

				const file = data.image.file
				let imageData
				if (file && file.size > 0) {
					const body = new FormData()
					body.append('file', file)
					try {
						const result = await uploadToCloudflare(body)
						if (!result.success) {
							ctx.addIssue({
								path: ['image', 'file'],
								code: z.ZodIssueCode.custom,
								message: 'Failed to upload image',
							})
							return z.NEVER
						}
						if (!result.data.success) {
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
							const imageToDelete = await prisma.image.findUnique({
								where: {id: data.image.id},
								select: {cloudflareId: true},
							})
							await deleteCloudflareImageTask.trigger({
								cloudflareImageId: imageToDelete?.cloudflareId,
								accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
								apiToken: process.env.CLOUDFLARE_API_TOKEN,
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

				return {
					...data,
					id: data.id || '__new_event__',
					startDate: startDateUtc,
					endDate: endDateUtc,
					clientId: client.id,
					draft: data.submit === EventFormSchema.shape.submit.Values.draft,
					address: {
						...data.address,
						type: AddressType.EVENT,
					},
					// newQuestions: questions
					// 	.filter(question => Boolean(question.question) && !question.id)
					// 	.map(({id, required, ...question}) => ({
					// 		...question,
					// 		required: required ?? false,
					// 	})) as Array<Required<QuestionFieldset>>,
					// updateQuestions: questions
					// 	.filter(
					// 		question => Boolean(question.question) && questionHasId(question),
					// 	)
					// 	.map(({required, ...question}) => ({
					// 		...question,
					// 		required: required ?? false,
					// 	})) as Array<Required<QuestionFieldset>>,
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
			},
		),
		async: true,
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

	const {
		id,
		submit,
		address,
		image,
		// newQuestions,
		// updateQuestions,
		...eventData
	} = submission.value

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

	const event = await prisma.event.upsert({
		where: {id},
		create: {
			...eventData,
			// questions: {
			// 	create: newQuestions,
			// },
			image: {
				create: imageData,
			},
		},
		update: {
			...eventData,
			// questions: {
			// 	deleteMany: {id: {notIn: updateQuestions.map(i => i.id)}},
			// 	updateMany: updateQuestions.map(i => ({where: {id: i.id}, data: i})),
			// 	create: newQuestions,
			// },
			image: {
				...(image?.id ? {delete: {id: image?.id}} : {}),
				create: imageData,
			},
		},
		select: {
			id: true,
			title: true,
			startDate: true,
			timezone: true,
			draft: true,
		},
	})

	await prisma.address.upsert({
		where: {addressableType: 'Event', addressableId: event.id},
		create: {
			...address,
			addressableType: Event.name,
			addressableId: event.id,
		},
		update: {
			...address,
		},
	})

	const startDate = format(
		toZonedTime(event.startDate, event.timezone),
		"EEEE, MMMM do, yyyy 'at' h:mm a",
	)

	return await redirectWithToast(`/events/${event.id}`, {
		title: `Your event was successfully ${event.draft ? 'saved for later' : id == '__new_event__' ? 'created' : 'updated'}!`,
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
			> | null
			questions: Array<Pick<Question, 'id' | 'question' | 'required'>>
			image:
				| (Pick<Image, 'id'> & {
						variants: Array<Pick<Variant, 'url'>>
				  })
				| null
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
		? format(toZonedTime(event.startDate, event.timezone), DATE_FORMAT)
		: currentDate.slice(0, 16)
	const defaultEndDate = event
		? format(toZonedTime(event.endDate, event.timezone), DATE_FORMAT)
		: dateInOneHour.slice(0, 16)

	const [form, fields] = useForm({
		constraint: getZodConstraint(EventFormSchema),
		lastResult: actionData?.result,
		defaultValue: {
			startDate: defaultStartDate,
			endDate: defaultEndDate,
			timezone: event?.timezone ?? localTimezone,
			...(event ? event : {}),
			// questions: event?.questions ?? [{}],
			image: event?.image,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventFormSchema})
		},
	})

	const address = fields.address.getFieldset()
	// const questions = fields.questions.getFieldList()

	const isPending = useIsPending()
	const {target, client} = usePlaceKit(placeKitApiKey)
	const street = useInputControl(address.street)
	const city = useInputControl(address.city)
	const state = useInputControl(address.state)
	const postalCode = useInputControl(address.postalCode)
	const country = useInputControl(address.country)
	const latitude = useInputControl(address.latitude)
	const longitude = useInputControl(address.longitude)
	client?.on('pick', (_value, item, _index) => {
		street.change(item.name)
		city.change(item.county || item.city)
		state.change(item.county || item.city)
		postalCode.change(item.zipcode[0])
		country.change(item.country)
		latitude.change(item.lat?.toString())
		longitude.change(item.lng?.toString())
	})
	const imageField = fields.image.getFieldset()
	const existingImage = Boolean(imageField.id.initialValue)
	const [previewImage, setPreviewImage] = useState<string | null>(
		event?.image?.variants?.[0].url || null,
	)
	const [imageLoaded, setImageLoaded] = useState(false)

	return (
		<Form method="POST" {...getFormProps(form)} encType="multipart/form-data">
			<div>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<button type="submit" className="sr-only" value="submit" name="submit">
					submit
				</button>
				{event?.id ? <input type="hidden" name="id" value={event.id} /> : null}
				<div className="grid grid-cols-2 gap-x-10">
					<div className="order-2 md:order-1">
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
							suffix={<PinSolidIcon className="size-5 text-primary-500" />}
							ref={target}
							labelProps={{
								htmlFor: address.street.id,
								children: 'Address',
							}}
							errors={address.street.errors}
						/>

						<div
							className={clsx({
								hidden:
									!address.city.value &&
									!address.state.value &&
									!address.postalCode.value &&
									!address.country.value &&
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
							/>
							<input
								{...getInputProps(address.longitude, {
									type: 'hidden',
								})}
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
					<div className="order-1 md:order-2">
						<fieldset {...getFieldsetProps(fields.image)}>
							<div className="flex flex-col">
								<div className="w-full">
									<div className="relative h-[500px] w-full sm:mx-auto">
										<label
											htmlFor={fields.image.id}
											className={clsx(
												'group absolute h-[500px] w-full md:mx-auto rounded-lg',
												{
													'bg-accent opacity-80 focus-within:opacity-100 hover:opacity-100':
														!previewImage,
													'cursor-pointer focus-within:ring-4': !existingImage,
												},
											)}
										>
											{previewImage ? (
												<div className="relative">
													<img
														src={previewImage}
														alt={event?.title ?? 'Event Image'}
														loading="lazy"
														onLoad={() => setImageLoaded(true)}
														className={clsx(
															'h-[500px] w-full md:w-full md:mx-auto rounded-lg object-cover objec-center',
															{
																'animate-bg-pulse': !imageLoaded,
															},
														)}
													/>
													{existingImage ? (
														<div className="pointer-events-none absolute right-3 top-3 rounded-sm bg-background px-2 py-1 text-sm text-secondary-foreground shadow-md">
															<PencilEditIcon />
														</div>
													) : (
														<div className="pointer-events-none absolute -right-0.5 -top-0.5 rotate-12 rounded-sm bg-secondary-100 px-2 py-1 text-sm text-secondary-foreground shadow-md">
															new
														</div>
													)}
												</div>
											) : (
												<div
													className={`flex h-[500px] w-full md:w-full md:mx-auto items-center justify-center rounded-lg border ${fields.image.errors?.length ? 'border-foreground-destructive' : 'border-foreground-muted'} text-4xl text-muted-foreground`}
												>
													<LocalistaEnvelope className="size-1/4" />
												</div>
											)}
											{existingImage ? (
												<input
													{...getInputProps(imageField.id, {type: 'hidden'})}
												/>
											) : null}
											<input
												aria-label="Image"
												className="absolute left-0 top-0 z-0 h-[500px] cursor-pointer opacity-0 w-full"
												onChange={event => {
													const file = event.target.files?.[0]

													if (file) {
														const reader = new FileReader()
														reader.onloadend = () => {
															setPreviewImage(reader.result as string)
														}
														reader.readAsDataURL(file)
													} else {
														setPreviewImage(null)
													}
												}}
												accept=".png,.gif,.jpeg,.jpg,.webp,.svg"
												{...getInputProps(imageField.file, {type: 'file'})}
											/>
										</label>
									</div>
									<div className="min-h-[32px] px-4 pb-3 pt-1">
										<ErrorList
											id={imageField.file.errorId}
											errors={imageField.file.errors}
										/>
									</div>
								</div>
							</div>
						</fieldset>
						{/* <div className="min-h-[104px]">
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
						</div> */}

						{/* <Field
							inputProps={{
								...getInputProps(fields.additionalLink, {type: 'text'}),
								placeholder: 'https://example.com',
							}}
							labelProps={{
								htmlFor: fields.additionalLink.id,
								children: 'Additional Link',
								className: 'text-secondary-700',
							}}
						/> */}
						{/* <div className="mb-10">
							<h4 className="text-secondary-900 mb-3">Questionnaire</h4>
							<Label>Ask guests questions when they RSVP</Label>
						</div>
						<ul className="flex flex-col gap-3">
							{questions.map((question, index) => (
								<li key={question.key}>
									<QuestionFieldset
										config={question}
										form={form}
										fields={fields}
										index={index}
									/>
								</li>
							))}
						</ul>
						<div className="flex justify-end">
							<Button
								{...form.insert.getButtonProps({name: fields.questions.name})}
								variant="link"
								className="group flex gap-3 items-centern !outline-none !border-0 !ring-0"
							>
								<span>add a question</span>
							</Button>
						</div> */}
					</div>
				</div>
			</div>

			<div className="flex flex-row-reverse justify-start gap-3">
				<Button
					type="submit"
					className="flex gap-3 items-center justify-center"
					value="submit"
					name="submit"
					disabled={isPending}
					variant={
						Boolean(form.errors?.length) ||
						Boolean(fields.title.errors?.length) ||
						Boolean(fields.startDate.errors?.length) ||
						Boolean(fields.endDate.errors?.length) ||
						Boolean(fields.description.errors?.length) ||
						Boolean(address.street.errors?.length) ||
						Boolean(address.street2.errors?.length) ||
						Boolean(address.city.errors?.length) ||
						Boolean(address.state.errors?.length) ||
						Boolean(address.postalCode.errors?.length) ||
						Boolean(address.country.errors?.length) ||
						Boolean(fields.capacity.errors?.length) // ||
							? // Boolean(fields.guestListApproval.errors?.length) ||
								// Boolean(fields.publicGuestList.errors?.length) ||
								// Boolean(fields.questions.errors?.length)
								'destructive'
							: 'primary'
					}
				>
					<span>Save</span>
					<Spinner active={isPending} />
				</Button>
				<Button
					variant="outline"
					type="submit"
					value="draft"
					name="submit"
					disabled={isPending}
					className="flex gap-3 items-center justify-center"
				>
					<span>Save for later</span>
				</Button>
				<Spinner active={isPending} />
			</div>
		</Form>
	)
}
