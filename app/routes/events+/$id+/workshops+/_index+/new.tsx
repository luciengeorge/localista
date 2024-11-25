import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {TeacherIcon} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	data,
} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'
import {z} from 'zod'
import {Field, Form, TextareaField} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export const EventWorkshopCreateSchema = z.object({
	eventId: z.string(),
	title: z.string().min(3),
	description: z.string().nullable().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId} = params
	const formData = await validatePostRequest(request)

	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = prisma.event.findFirst({
		where: {
			id: eventId,
			clientId,
		},
	})

	if (!event) {
		return data(
			{status: 'error', result: 'Event not found'},
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Event not found',
				}),
			},
		)
	}

	const submission = parseWithZod(formData, {
		schema: EventWorkshopCreateSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {title, description} = submission.value

	await prisma.workshop
		.create({
			data: {title, description, eventId},
		})
		.catch(async e => {
			throw data(
				{status: 'error', result: submission.reply()},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: e.message,
						title: 'Error',
					}),
				},
			)
		})

	return await redirectWithToast(`../`, {
		description: 'Your event workshop was created!',
		status: 'success',
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const {id: eventId} = params

	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	return {eventId}
}

export default function WorkshopForm() {
	const navigate = useNavigate()
	const {eventId} = useLoaderData<typeof loader>()

	const [open, setOpen] = useState(true)

	const [form, fields] = useForm({
		id: 'event-workshop-form',
		constraint: getZodConstraint(EventWorkshopCreateSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventWorkshopCreateSchema})
		},
	})

	return (
		<Dialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(false)
					navigate('../')
				}
			}}
		>
			<DialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<TeacherIcon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Add a new workshop</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="w-full">
					<input type="hidden" name="eventId" value={eventId} />
					<Field
						inputProps={{
							...getInputProps(fields.title, {type: 'text'}),
							placeholder: 'Title your workshop',
						}}
						labelProps={{
							htmlFor: fields.title.id,
							children: 'Title',
						}}
						errors={fields.title.errors}
					/>
					<TextareaField
						textareaProps={{
							...getInputProps(fields.description, {type: 'text'}),
							placeholder: 'Describe your workshop',
						}}
						labelProps={{
							htmlFor: fields.description.id,
							children: 'Description',
						}}
						errors={fields.description.errors}
					/>

					<Button type="submit">Add</Button>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
