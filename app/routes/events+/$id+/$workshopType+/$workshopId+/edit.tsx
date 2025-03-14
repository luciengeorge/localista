import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {TeacherIcon} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	data,
} from '@remix-run/node'
import {useLoaderData, useLocation, useNavigate} from '@remix-run/react'
import pluralize from 'pluralize'
import {useEffect, useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Field, Form, TextAreaField} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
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
import {WorkshopTypeSchema} from '../route'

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

	const {workshopId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)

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

	return {workshop, type}
}

export default function WorkshopForm() {
	const navigate = useNavigate()
	const {workshop, type} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(true)
	const {pathname} = useLocation()
	const [form, fields] = useForm({
		id: `event-${type}-form-${workshop.id}`,
		constraint: getZodConstraint(EventWorkshopEditSchema),
		defaultValue: {
			title: workshop.title,
			description: workshop.description ?? null,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventWorkshopEditSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		setOpen(
			!!pathname.match(
				/^\/events\/(?<eventId>\w+)\/(?<workshopType>\w+)\/(?<workshopId>\w+)\/edit\/?/,
			),
		)
	}, [open, pathname])

	return (
		<ResponsiveDialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate(`../?workshop=${workshop.id}`)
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
								Edit {pluralize.singular(type)}
							</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="w-full">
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
					<div className="flex justify-end">
						<Button type="submit" disabled={isPending}>
							Save <Spinner active={isLoading} className="size-4" />
						</Button>
					</div>
				</Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
