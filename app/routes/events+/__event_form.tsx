import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import '@placekit/autocomplete-js/dist/placekit-autocomplete.css'
import {usePlaceKit} from '@placekit/autocomplete-react'
import {type Event, type EventAddress, type Question} from '@prisma/client'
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
import {Label} from '~/components/label'
import {QuestionFieldset} from '~/components/question_fieldset'
import {Spinner} from '~/components/spinner.tsx'
import {SubmitButton} from '~/components/submit_button.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {useIsPending} from '~/utils/misc.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

const EventAddressSchema = z.object({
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
	eventAddress: EventAddressSchema,
	capacity: z
		.number()
		.gt(0, {message: 'Capacity must be greater than 0'})
		.int({message: 'Capacity must be a whole number'})
		.optional(),
	publicGuestList: z.boolean().optional(),
	guestListApproval: z.boolean().optional(),
	additionalLink: z.string().url().optional(),
	questions: z.array(QuestionFieldsetSchema).optional(),
	submit: z.enum(['submit', 'draft']),
})

type QuestionFieldset = z.infer<typeof QuestionFieldsetSchema>

function questionHasId(
	question: QuestionFieldset,
): question is QuestionFieldset & {id: NonNullable<QuestionFieldset['id']>} {
	return question.id != null
}

export const action = serverOnly$(async ({request}: ActionFunctionArgs) => {
	await requireUser(request)
	const client = await requireClient(request)

	const formData = await request.formData()

	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: EventFormSchema.transform(({questions = [], ...data}, ctx) => {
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
				draft: data.submit === EventFormSchema.shape.submit.Values.draft,
				newQuestions: questions
					.filter(question => Boolean(question.question) && !question.id)
					.map(({id, required, ...question}) => ({
						...question,
						required: required ?? false,
					})) as Array<Required<QuestionFieldset>>,
				updateQuestions: questions
					.filter(
						question => Boolean(question.question) && questionHasId(question),
					)
					.map(({required, ...question}) => ({
						...question,
						required: required ?? false,
					})) as Array<Required<QuestionFieldset>>,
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

	const {submit, eventAddress, newQuestions, updateQuestions, ...eventData} =
		submission.value

	const event = await prisma.event.upsert({
		where: {id: eventData?.id ?? '__new_event__'},
		create: {
			...eventData,
			eventAddress: {
				create: eventAddress,
			},
			questions: {
				create: newQuestions,
			},
		},
		update: {
			...eventData,
			eventAddress: {
				update: eventAddress,
			},
			questions: {
				deleteMany: {id: {notIn: updateQuestions.map(i => i.id)}},
				updateMany: updateQuestions.map(i => ({where: {id: i.id}, data: i})),
				create: newQuestions,
			},
		},
		select: {
			id: true,
			title: true,
			startDate: true,
			timezone: true,
			draft: true,
			eventAddress: {select: {id: true}},
		},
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
			eventAddress: Pick<
				EventAddress,
				'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
			> | null
			questions: Array<Pick<Question, 'id' | 'question' | 'required'>>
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

	const [form, fields] = useForm({
		constraint: getZodConstraint(EventFormSchema),
		lastResult: actionData?.result,
		defaultValue: {
			startDate: defaultStartDate,
			endDate: defaultEndDate,
			timezone: event?.timezone ?? localTimezone,
			...(event ? event : {}),
			questions: event?.questions ?? [{}],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventFormSchema})
		},
	})

	const eventAddress = fields.eventAddress.getFieldset()
	const questions = fields.questions.getFieldList()

	const isPending = useIsPending()
	const {target, client} = usePlaceKit(placeKitApiKey)
	const street = useInputControl(eventAddress.street)
	const city = useInputControl(eventAddress.city)
	const state = useInputControl(eventAddress.state)
	const postalCode = useInputControl(eventAddress.postalCode)
	const country = useInputControl(eventAddress.country)
	const latitude = useInputControl(eventAddress.latitude)
	const longitude = useInputControl(eventAddress.longitude)
	client?.on('pick', (_value, item, _index) => {
		street.change(item.name)
		city.change(item.county || item.city)
		state.change(item.county || item.city)
		postalCode.change(item.zipcode[0])
		country.change(item.country)
		latitude.change(item.lat?.toString())
		longitude.change(item.lng?.toString())
	})

	return (
		<Form method="POST" {...getFormProps(form)}>
			<div>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<button
					type="submit"
					className="hidden sr-only"
					value="submit"
					name="submit"
				>
					submit
				</button>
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
								...getInputProps(eventAddress.street, {type: 'text'}),
								autoComplete: 'street-address',
								placeholder: '123 Main st, New York, NY',
							}}
							ref={target}
							labelProps={{
								htmlFor: eventAddress.street.id,
								children: 'Address',
							}}
							errors={eventAddress.street.errors}
						/>

						<div
							className={clsx({
								hidden:
									!eventAddress.city.value &&
									!eventAddress.state.value &&
									!eventAddress.postalCode.value &&
									!eventAddress.country.value &&
									!eventAddress.street.errors?.length &&
									!eventAddress.street2.errors?.length &&
									!eventAddress.city.errors?.length &&
									!eventAddress.state.errors?.length &&
									!eventAddress.postalCode.errors?.length &&
									!eventAddress.country.errors?.length,
							})}
						>
							<Field
								inputProps={{
									...getInputProps(eventAddress.street2, {type: 'text'}),
									placeholder: 'Apt 123',
								}}
								labelProps={{
									htmlFor: eventAddress.street2.id,
									children: 'Address 2',
									className: 'text-secondary-700',
								}}
								errors={eventAddress.street2.errors}
							/>

							<div className="grid grid-cols-2 gap-x-3">
								<Field
									inputProps={{
										...getInputProps(eventAddress.city, {type: 'text'}),
										placeholder: 'City',
									}}
									labelProps={{
										htmlFor: eventAddress.city.id,
										children: 'City',
										className: 'text-secondary-700',
									}}
									errors={eventAddress.city.errors}
								/>

								<Field
									inputProps={{
										...getInputProps(eventAddress.state, {type: 'text'}),
										placeholder: 'State',
									}}
									labelProps={{
										htmlFor: eventAddress.state.id,
										children: 'State',
										className: 'text-secondary-700',
									}}
									errors={eventAddress.state.errors}
								/>
							</div>

							<div className="grid grid-cols-2 gap-x-3">
								<Field
									inputProps={{
										...getInputProps(eventAddress.postalCode, {type: 'text'}),
										placeholder: 'Postal Code',
									}}
									labelProps={{
										htmlFor: eventAddress.postalCode.id,
										children: 'Postal Code',
										className: 'text-secondary-700',
									}}
									errors={eventAddress.postalCode.errors}
								/>

								<ComboboxField
									inputProps={{
										...getInputProps(eventAddress.country, {type: 'text'}),
									}}
									labelProps={{
										htmlFor: eventAddress.country.id,
										children: 'Country',
									}}
									errors={eventAddress.country.errors}
									records={countries}
								/>
							</div>
							<input
								{...getInputProps(eventAddress.latitude, {
									type: 'hidden',
								})}
							/>
							<input
								{...getInputProps(eventAddress.longitude, {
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
						<div className="mb-10">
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
							<SubmitButton
								{...form.insert.getButtonProps({name: fields.questions.name})}
								variant="link"
								className="group flex gap-3 items-centern !outline-none !border-0 !ring-0"
							>
								<span>add a question</span>
							</SubmitButton>
						</div>
					</div>
				</div>
			</div>

			<div className="flex flex-row-reverse justify-start gap-3">
				<SubmitButton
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
						Boolean(eventAddress.street.errors?.length) ||
						Boolean(eventAddress.street2.errors?.length) ||
						Boolean(eventAddress.city.errors?.length) ||
						Boolean(eventAddress.state.errors?.length) ||
						Boolean(eventAddress.postalCode.errors?.length) ||
						Boolean(eventAddress.country.errors?.length) ||
						Boolean(fields.capacity.errors?.length) ||
						Boolean(fields.guestListApproval.errors?.length) ||
						Boolean(fields.publicGuestList.errors?.length) ||
						Boolean(fields.questions.errors?.length)
							? 'destructive'
							: 'default'
					}
				>
					<span>Next</span>
					<Spinner active={isPending} />
				</SubmitButton>
				<SubmitButton
					variant="outline"
					type="submit"
					value="draft"
					name="submit"
					disabled={isPending}
					className="flex gap-3 items-center justify-center"
				>
					<span>Save for later</span>
				</SubmitButton>
				<Spinner active={isPending} />
			</div>
		</Form>
	)
}
