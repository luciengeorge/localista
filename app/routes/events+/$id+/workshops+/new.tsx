import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {TeacherIcon} from '@hugeicons/react'
import {WorkshopType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	data,
} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {ErrorList, Field, Form, TextareaField} from '~/components/forms'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {Label} from '~/components/ui/label'
import {Link} from '~/components/ui/link'
import {RadioGroup, RadioGroupItem} from '~/components/ui/radio-group'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from '~/components/ui/responsive-dialog'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'

export const EventWorkshopCreateSchema = z.object({
	eventId: z.string(),
	title: z.string().min(3),
	type: z.nativeEnum(WorkshopType).default(WorkshopType.WORKSHOP),
	description: z.string().nullable().optional(),
})

export const handle = {
	breadcrumb: 'new',
}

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

	const {title, description, type} = submission.value

	await prisma.workshop
		.create({
			data: {title, description, type, eventId},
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
		defaultValue: {
			type: WorkshopType.WORKSHOP,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventWorkshopCreateSchema})
		},
	})
	const workshopType = useInputControl(fields.type)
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
							<ResponsiveDialogTitle>Add a new workshop</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="w-full">
					<input type="hidden" name="eventId" value={eventId} />
					<input
						{...getInputProps(fields.type, {
							type: 'hidden',
						})}
						value={workshopType.value}
					/>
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

					<Label htmlFor={fields.type.id}>What type of workshop is this?</Label>
					<RadioGroup
						defaultValue={workshopType.value}
						onValueChange={workshopType.change}
						className="flex mt-2"
					>
						<div className="flex items-center space-x-2 group">
							<RadioGroupItem
								value={WorkshopType.WORKSHOP}
								id={WorkshopType.WORKSHOP}
								className="hidden"
							/>
							<Label
								htmlFor={WorkshopType.WORKSHOP}
								className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
							>
								workshop
							</Label>
						</div>
						<div className="flex items-center space-x-2 group">
							<RadioGroupItem
								value={WorkshopType.VISIT}
								id={WorkshopType.VISIT}
								className="hidden"
							/>
							<Label
								htmlFor={WorkshopType.VISIT}
								className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
							>
								visit
							</Label>
						</div>
					</RadioGroup>
					<InputErrorWrapper>
						<ErrorList id={fields.type.errorId} errors={fields.type.errors} />
					</InputErrorWrapper>

					<div className="flex items-center justify-end gap-3">
						<Link to=".." className={buttonVariants({variant: 'default'})}>
							Cancel
						</Link>
						<Button type="submit" disabled={isPending}>
							Add Workshop <Spinner active={isLoading} className="size-4" />
						</Button>
					</div>
				</Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
