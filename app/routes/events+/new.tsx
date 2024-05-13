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
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {CheckboxField, Field, TextareaField} from '~/components/forms'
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
	title: z.string(),
	description: z.string(),
	startDate: z.date(),
	endDate: z.date(),
	address: z.string(),
	capacity: z.number().gt(0).int(),
	publicGuestList: z.boolean(),
	guestListApproval: z.boolean(),
	additionalLink: z.string().url().nullable(),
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

	const submission = parseWithZod(formData, {schema: NewEventSchema})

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

	const event = await prisma.event.create({
		data: {...submission.value, clientId: client.id},
		select: {title: true, startDate: true},
	})

	const startDate = event.startDate.toLocaleString('en-US', {
		month: 'long',
		day: '2-digit',
		year: 'numeric',
	})

	return await redirectWithToast('/events', {
		title: 'Your event was successfully created',
		description: `${event.title} will happen on ${startDate}`,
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

	return (
		<>
			<h2 className="heading mb-4">New Event</h2>
			<Form
				method="POST"
				{...getFormProps(form)}
				className="h-full flex flex-col justify-between"
			>
				<div>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<div className="grid grid-cols-2 gap-x-3">
						<div>
							<Field
								inputProps={{...getInputProps(fields.title, {type: 'text'})}}
								labelProps={{
									htmlFor: fields.title.id,
									children: 'title',
								}}
								errors={fields.title.errors}
							/>

							<div className="grid grid-cols-2 gap-x-3">
								<Field
									inputProps={{
										...getInputProps(fields.startDate, {type: 'date'}),
									}}
									labelProps={{
										htmlFor: fields.startDate.id,
										children: 'Start date',
									}}
									errors={fields.startDate.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.endDate, {type: 'date'}),
									}}
									labelProps={{
										htmlFor: fields.endDate.id,
										children: 'End date',
									}}
									errors={fields.endDate.errors}
								/>
							</div>

							<Field
								inputProps={{...getInputProps(fields.address, {type: 'text'})}}
								labelProps={{htmlFor: fields.address.id, children: 'Address'}}
								errors={fields.address.errors}
							/>

							<Field
								inputProps={{
									...getInputProps(fields.capacity, {type: 'number'}),
								}}
								labelProps={{htmlFor: fields.capacity.id, children: 'Capacity'}}
								errors={fields.capacity.errors}
							/>

							<TextareaField
								textareaProps={{
									...getTextareaProps(fields.description),
									className: 'resize-none',
								}}
								labelProps={{
									htmlFor: fields.description.id,
									children: 'description',
								}}
							/>
						</div>
						<div>
							<CheckboxField
								buttonProps={{
									...getInputProps(fields.guestListApproval, {
										type: 'checkbox',
									}),
								}}
								labelProps={{
									htmlFor: fields.guestListApproval.id,
									children: 'Guest list approval',
								}}
								errors={fields.guestListApproval.errors}
							/>

							<CheckboxField
								buttonProps={{
									...getInputProps(fields.publicGuestList, {type: 'checkbox'}),
								}}
								labelProps={{
									htmlFor: fields.publicGuestList.id,
									children: 'Guest list display',
								}}
								errors={fields.publicGuestList.errors}
							/>

							<Field
								inputProps={{
									...getInputProps(fields.additionalLink, {type: 'text'}),
								}}
								labelProps={{
									htmlFor: fields.additionalLink.id,
									children: 'Additional link',
								}}
							/>
						</div>
					</div>
				</div>

				<SubmitButton
					type="submit"
					className="w-full flex gap-3"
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
					<span className="flex gap-2 items-center justify-center">
						Create Event
					</span>
					<Spinner active={isPending} />
				</SubmitButton>
			</Form>
		</>
	)
}
