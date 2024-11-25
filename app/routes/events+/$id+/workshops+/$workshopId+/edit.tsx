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

export const EventWorkshopEditSchema = z.object({
	title: z.string().min(3),
	description: z.string().nullable().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {workshopId} = params
	const formData = await validatePostRequest(request)

	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const workshop = await prisma.workshop.findUnique({
		where: {id: workshopId, event: {clientId}},
	})

	invariantResponse(workshop, 'Workshop not found', {status: 404})

	const submission = parseWithZod(formData, {
		schema: EventWorkshopEditSchema,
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
		.update({
			where: {id: workshopId},
			data: {title, description},
		})
		.catch(async e => {
			throw data(
				{status: 'error', result: 'Error updating workshop'},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: 'Error updating workshop',
					}),
				},
			)
		})

	return await redirectWithToast(`../`, {
		description: 'Your event workshop was updated!',
		status: 'success',
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const {workshopId} = params

	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const workshop = await prisma.workshop.findUnique({
		where: {id: workshopId, event: {clientId}},
		select: {
			id: true,
			title: true,
			description: true,
		},
	})

	invariantResponse(workshop, 'Workshop not found', {status: 404})

	return {workshop}
}

export default function WorkshopForm() {
	const navigate = useNavigate()

	const {workshop} = useLoaderData<typeof loader>()

	const [open, setOpen] = useState(true)

	const [form, fields] = useForm({
		id: 'event-workshop-form',
		constraint: getZodConstraint(EventWorkshopEditSchema),
		defaultValue: {
			title: workshop.title,
			description: workshop.description ?? null,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventWorkshopEditSchema})
		},
	})

	return (
		<Dialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(false)
					navigate(`../?workshop=${workshop.id}`)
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
							<DialogTitle>Edit workshop</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="w-full">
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
					<Button type="submit">Save</Button>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
