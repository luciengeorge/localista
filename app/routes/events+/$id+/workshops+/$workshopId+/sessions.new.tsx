import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Clock01Icon} from '@hugeicons/react'
import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'
import {z} from 'zod'
import {CalendarField, Form} from '~/components/forms'
import {Label} from '~/components/label'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export const WorkshopSessionCreateSchema = z.object({
	workshopId: z.string(),
	hostId: z.string().nullable().optional(),
	plannedStartTime: z.string().nullable().optional(),
	plannedEndTime: z.string().nullable().optional(),
})

export async function action({request}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const workshop = await prisma.workshop.findUnique({
		where: {
			id: formData.get('workshopId')?.toString() ?? '',
			event: {clientId},
		},
	})

	invariantResponse(workshop, 'Workshop not found', {status: 404})

	const event = await prisma.event.findUnique({
		where: {
			id: workshop.eventId,
			clientId,
		},
		select: {
			startDate: true,
			endDate: true,
		},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	const plannedStartTime = new Date(
		formData.get('plannedStartTime')?.toString() ?? '',
	)
	const plannedEndTime = new Date(
		formData.get('plannedEndTime')?.toString() ?? '',
	)

	if (
		plannedEndTime < new Date(event.startDate) ||
		plannedEndTime > new Date(event.endDate) ||
		plannedStartTime < new Date(event.startDate) ||
		plannedStartTime > new Date(event.endDate)
	) {
		return {
			status: 'error',
			result: 'Planned session time is out of event bounds',
		}
	}

	const submission = parseWithZod(formData, {
		schema: WorkshopSessionCreateSchema,
	})

	if (submission.status !== 'success') {
		return {
			status: 'error',
			result: submission.reply(),
		}
	}

	const sessionInfo = submission.value

	await prisma.workshopSession.create({data: sessionInfo}).catch(async () => {
		throw data(
			{status: 'error', result: submission.reply()},
			{
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Error creating workshop session',
				}),
			},
		)
	})

	return await redirectWithToast(`../?workshop=${workshop.id}`, {
		status: 'success',
		description: `Workshop session created`,
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const workshopId = params.workshopId
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const workshop = await prisma.workshop.findUnique({
		where: {id: workshopId, event: {clientId}},
		select: {
			id: true,
		},
	})

	invariantResponse(workshop, 'Workshop not found', {status: 404})

	const clientUsers = await prisma.user.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	return {
		workshop,
		clientUsers,
	}
}

export default function NewSessionRoute() {
	const navigate = useNavigate()
	const {workshop, clientUsers} = useLoaderData<typeof loader>()

	const [open, setOpen] = useState(true)

	const [form, fields] = useForm({
		id: 'event-workshop-session-form',
		constraint: getZodConstraint(WorkshopSessionCreateSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: WorkshopSessionCreateSchema,
			})
		},
	})

	const plannedStartTime = useInputControl(fields.plannedStartTime)
	const plannedEndTime = useInputControl(fields.plannedEndTime)
	const hostId = useInputControl(fields.hostId)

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
						<Clock01Icon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Add a session</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="space-y-6">
					<input type="hidden" name="workshopId" value={workshop.id} />

					<div>
						<Label htmlFor={fields.hostId.id}>Host</Label>
						<Select
							onValueChange={newHostId => hostId.change(newHostId)}
							value={hostId.value ?? undefined}
						>
							<SelectTrigger>
								<SelectValue placeholder="Who's hosting this session?" />
							</SelectTrigger>
							<SelectContent>
								{clientUsers.map(user => (
									<SelectItem
										className="text-secondary-950 group"
										value={user.id}
										key={`client-user-${user.id}`}
									>
										{user.firstName + ' ' + user.lastName}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-4">
						<CalendarField
							showClearButton
							wrapperProps={{
								className: 'flex flex-row items-center gap-x-2',
							}}
							inputProps={{
								...getInputProps(fields.plannedStartTime, {
									type: 'hidden',
								}),
								defaultValue: plannedStartTime.value,
							}}
							calendarProps={{
								mode: 'single',
								selected: plannedStartTime.value
									? new Date(plannedStartTime.value)
									: undefined,
								onSelect: date => {
									plannedStartTime.change(date ? date.toISOString() : undefined)
								},
								dateField: plannedStartTime,
							}}
							labelProps={{
								htmlFor: fields.plannedStartTime.id,
								children: 'Starts',
							}}
						/>
						<CalendarField
							showClearButton
							wrapperProps={{
								className: 'flex flex-row items-center gap-x-2',
							}}
							inputProps={{
								...getInputProps(fields.plannedEndTime, {
									type: 'hidden',
								}),
								defaultValue: plannedEndTime.value,
							}}
							calendarProps={{
								mode: 'single',
								selected: plannedEndTime.value
									? new Date(plannedEndTime.value)
									: undefined,
								onSelect: date => {
									plannedEndTime.change(date ? date.toISOString() : undefined)
								},
								dateField: plannedEndTime,
							}}
							labelProps={{
								htmlFor: fields.plannedEndTime.id,
								children: 'Ends',
							}}
						/>
					</div>

					<div className="flex gap-4">
						<Button type="submit">Add Session</Button>
						<Button
							type="button"
							variant="outline"
							onClick={() => navigate(`../?workshop=${workshop.id}`)}
						>
							Cancel
						</Button>
					</div>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
