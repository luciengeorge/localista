import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {TeacherIcon} from '@hugeicons/react'
import {type WorkshopType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	data,
} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import pluralize from 'pluralize'
import {useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Field, Form, TextAreaField} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {Link} from '~/components/ui/link'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from '~/components/ui/responsive-dialog'
import {useIsPending} from '~/hooks/use-is-pending'
import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {WorkshopTypeSchema} from './route'

export const EventWorkshopCreateSchema = z.object({
	eventId: z.string(),
	title: z.string().min(3),
	description: z.string().nullable().optional(),
})

export const handle = {
	breadcrumb: 'new',
}

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId, workshopType} = params
	const formData = await validatePostRequest(request)
	const type = WorkshopTypeSchema.parse(workshopType)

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
			data: {
				title,
				description,
				type: pluralize.singular(type).toUpperCase() as WorkshopType,
				eventId,
			},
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

	return await redirectWithToast(`../?tab=${type.toLowerCase()}`, {
		description: `Your ${pluralize.singular(type)} was created!`,
		status: 'success',
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const {id: eventId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {eventId, type}
}

export default function WorkshopForm() {
	const navigate = useNavigate()
	const {eventId, type} = useLoaderData<typeof loader>()

	const [open, setOpen] = useState(true)

	const [form, fields] = useForm({
		id: 'event-workshop-form',
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventWorkshopCreateSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<ResponsiveDialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(false)
					navigate('../')
				}
			}}
		>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center mt-3">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<TeacherIcon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>
								Create a new {pluralize.singular(type)}
							</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="w-full">
					<input type="hidden" name="eventId" value={eventId} />
					<Field
						inputProps={{
							...getInputProps(fields.title, {type: 'text'}),
							placeholder: `Your ${pluralize.singular(type)}'s name`,
						}}
						labelProps={{
							htmlFor: fields.title.id,
							children: 'Title',
						}}
						errors={fields.title.errors}
					/>
					<TextAreaField
						textareaProps={{
							...getInputProps(fields.description, {type: 'text'}),
							placeholder: `Describe your ${pluralize.singular(type)}`,
						}}
						labelProps={{
							htmlFor: fields.description.id,
							children: 'Description',
						}}
						errors={fields.description.errors}
					/>

					<div className="flex items-center justify-end gap-3">
						<Link to=".." className={buttonVariants({variant: 'default'})}>
							Cancel
						</Link>
						<Button type="submit" disabled={isPending}>
							Add {pluralize.singular(type)}{' '}
							<Spinner active={isLoading} className="size-4" />
						</Button>
					</div>
				</Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
