import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {getLocalTimeZone} from '@internationalized/date'
import '@placekit/autocomplete-js/dist/placekit-autocomplete.css'
import {usePlaceKit} from '@placekit/autocomplete-react'
import {
	json,
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Form, useActionData, useLoaderData} from '@remix-run/react'
import {add, isAfter, startOfHour, sub} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import moment from 'moment-timezone'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import newEventAssetUrlStylesheet from '~/assets/stylesheets/events/new.css?url'
import {
	CheckboxField,
	ComboboxField,
	Field,
	TextareaField,
} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

const NewEventSchema = z.object({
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
	address: z.string({message: 'Please enter an address'}),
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

export const links: LinksFunction = () => [
	{rel: 'stylesheet', href: newEventAssetUrlStylesheet},
]

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	await requireClient(request)

	const localTimezone = getLocalTimeZone()
	const now = new Date()
	const currentDate = startOfHour(
		add(
			sub(now, {
				minutes: now.getTimezoneOffset(),
			}),
			{
				hours: 1,
			},
		),
	)
	const dateInOneHour = add(currentDate, {hours: 1})
	const timezones = moment.tz.names()

	return json({
		localTimezone,
		currentDate,
		dateInOneHour,
		timezones,
		placeKitApiKey: process.env.PLACEKIT_API_KEY,
	})
}
export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)

	const formData = await request.formData()

	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: NewEventSchema.transform((data, ctx) => {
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
				startDate: toZonedTime(startDateUtc, 'UTC'),
				endDate: toZonedTime(endDateUtc, 'UTC'),
				clientId: client.id,
				draft: data.submit === NewEventSchema.shape.submit.Values.draft,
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

	const event = await prisma.event.create({
		data: {...eventData},
		select: {title: true, startDate: true, timezone: true, draft: true},
	})

	const startDate = toZonedTime(event.startDate, event.timezone).toLocaleString(
		'en-US',
		{
			month: 'long',
			day: '2-digit',
			year: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			timeZone: event.timezone,
		},
	)

	return await redirectWithToast('/events', {
		title: `Your event was successfully ${event.draft ? 'saved for later' : 'created'}!`,
		description: `${event.title} will happen on ${startDate}`,
	})
}

export default function NewEvent() {
	const {localTimezone, currentDate, dateInOneHour, timezones, placeKitApiKey} =
		useLoaderData<typeof loader>()
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(NewEventSchema),
		lastResult: actionData?.result,
		defaultValue: {
			startDate: currentDate.slice(0, 16),
			endDate: dateInOneHour.slice(0, 16),
			timezone: localTimezone,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewEventSchema})
		},
	})
	const isPending = useIsPending()
	const {target, client} = usePlaceKit(placeKitApiKey, {
		panel: {
			className: '',
		},
	})
	client?.on('pick', (value, item, index) => {
		console.log('picked', value, item, index)
	})

	return (
		<>
			<h2 className="heading mb-4">Enter your event details</h2>
			<Form method="POST" {...getFormProps(form)}>
				<div>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<div className="grid grid-cols-2 gap-x-3">
						<div>
							<Field
								inputProps={{...getInputProps(fields.title, {type: 'text'})}}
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
									...getInputProps(fields.address, {type: 'text'}),
									autoComplete: 'street-address',
									placeholder: '123 Main st, New York, NY',
								}}
								ref={target}
								labelProps={{htmlFor: fields.address.id, children: 'Address'}}
								errors={fields.address.errors}
							/>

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
		</>
	)
}
