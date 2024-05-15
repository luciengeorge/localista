import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import flatpickr from 'flatpickr'
import 'flatpickr/dist/flatpickr.min.css'
import rangePlugin from 'flatpickr/dist/plugins/rangePlugin'
import 'flatpickr/dist/themes/confetti.css'
import {useEffect, useMemo, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {CheckboxField, Field, TextareaField} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {SubmitButton} from '~/components/submit_button'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {useIsPending} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

const NewEventSchema = z
	.object({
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
		address: z.string({message: 'Please enter an address'}),
		capacity: z
			.number()
			.gt(0, {message: 'Capacity must be greater than 0'})
			.int({message: 'Capacity must be a whole number'})
			.optional(),
		publicGuestList: z.boolean().optional(),
		guestListApproval: z.boolean().optional(),
		additionalLink: z.string().url().optional(),
		intent: z.string(),
	})
	.superRefine((data, ctx) => {
		console.log('super refine')
		if (data.startDate >= data.endDate) {
			ctx.addIssue({
				path: ['endDate'],
				fatal: true,
				code: z.ZodIssueCode.custom,
				message: 'End date must be after start date',
			})
			return z.NEVER
		}
	})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	await requireClient(request)

	return json({})
}
export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const submission = parseWithZod(formData, {
		schema: intent => {
			console.log({intent})
			return NewEventSchema.superRefine((data, ctx) => {
				console.log({intent, data})
			})
		},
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

	// const event = await prisma.event.create({
	// 	data: {...submission.value, clientId: client.id},
	// 	select: {title: true, startDate: true},
	// })

	// const startDate = event.startDate.toLocaleString('en-US', {
	// 	month: 'long',
	// 	day: '2-digit',
	// 	year: 'numeric',
	// 	hour: 'numeric',
	// 	minute: 'numeric',
	// })

	return await redirectWithToast('/events/new', {
		description: 'Your event was successfully created',
		// description: `${event.title} will happen on ${startDate}`,
	})
}

export default function NewEvent() {
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(NewEventSchema),
		lastResult: actionData?.result,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewEventSchema})
		},
	})
	const isPending = useIsPending()
	const startDateRef = useRef<HTMLInputElement>(null)
	const endDateRef = useRef<HTMLInputElement>(null)
	const currentDate = useMemo(() => new Date(), [])
	const dateInOneHour = useMemo(
		() => new Date(currentDate.getTime() + 60 * 60 * 1000),
		[currentDate],
	)

	useEffect(() => {
		if (!startDateRef.current || !endDateRef.current) return

		flatpickr(startDateRef.current, {
			mode: 'range',
			// @ts-ignore
			plugins: [new rangePlugin({input: endDateRef.current})],
			altInput: true,
			minDate: 'today',
			enableTime: true,
			defaultDate: [currentDate, dateInOneHour],
		})
	}, [currentDate, dateInOneHour])

	return (
		<>
			<h2 className="heading mb-4">New Event</h2>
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
											type: 'text',
										}),
										ref: startDateRef,
									}}
									labelProps={{
										htmlFor: fields.startDate.id,
										children: 'Start Date',
										className: 'text-secondary-700',
									}}
									errors={fields.startDate.errors}
								/>

								<Field
									inputProps={{
										...getInputProps(fields.endDate, {
											type: 'text',
										}),
										ref: endDateRef,
									}}
									labelProps={{
										htmlFor: fields.endDate.id,
										children: 'End Date',
										className: 'text-secondary-700',
									}}
									errors={fields.endDate.errors}
								/>
							</div>

							<Field
								inputProps={{
									...getInputProps(fields.address, {type: 'text'}),
									placeholder: 'Location',
								}}
								labelProps={{
									htmlFor: fields.address.id,
									children: 'Address',
									className: 'text-secondary-700',
								}}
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
						name="intent"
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
						name="intent"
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
