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
import {useActionData, useLoaderData, useNavigate} from '@remix-run/react'
import {useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {CalendarField, ErrorList, Form} from '~/components/forms'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Label} from '~/components/label'
import {Spinner} from '~/components/spinner'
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
import {useIsPending} from '~/utils/misc'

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

	const submission = parseWithZod(formData, {
		schema: WorkshopSessionCreateSchema.superRefine((data, ctx) => {
			const plannedStartTime = new Date(data.plannedStartTime?.toString() ?? '')
			const plannedEndTime = new Date(data.plannedEndTime?.toString() ?? '')
			if (
				plannedEndTime < new Date(event.startDate) ||
				plannedEndTime > new Date(event.endDate) ||
				plannedStartTime < new Date(event.startDate) ||
				plannedStartTime > new Date(event.endDate)
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Planned session time is out of event bounds',
					path: ['plannedEndTime'],
				})
				return z.NEVER
			}
		}),
	})

	if (submission.status !== 'success') {
		return data({
			status: 'error',
			result: submission.reply(),
		} as const)
	}

	const sessionInfo = submission.value

	const workshopSession = await prisma.workshopSession
		.create({
			data: sessionInfo,
			select: {id: true, workshop: {select: {type: true}}},
		})
		.catch(async () => {
			throw data({status: 'error', result: submission.reply()} as const, {
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Error creating workshop session',
				}),
			})
		})

	return await redirectWithToast(
		`../?workshop=${workshop.id}&tab=${workshopSession.workshop.type.toLowerCase()}`,
		{
			status: 'success',
			description: `Workshop session created`,
		},
	)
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
	const actionData = useActionData<typeof action>()

	const [open, setOpen] = useState(true)

	const [form, fields] = useForm({
		id: 'event-workshop-session-form',
		constraint: getZodConstraint(WorkshopSessionCreateSchema),
		lastResult: actionData?.status === 'error' ? actionData.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: WorkshopSessionCreateSchema,
			})
		},
	})

	const plannedStartTime = useInputControl(fields.plannedStartTime)
	const plannedEndTime = useInputControl(fields.plannedEndTime)
	const hostId = useInputControl(fields.hostId)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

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
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<Clock01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Add a session</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)}>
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
						<InputErrorWrapper>
							<ErrorList
								id={fields.hostId.errorId}
								errors={fields.hostId.errors}
							/>
						</InputErrorWrapper>
					</div>

					<div className="grow grid grid-cols-[auto_1fr]">
						<CalendarField
							showClearButton
							wrapperProps={{
								className:
									'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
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
								className: '!shrink-0 flex items-center',
							}}
						/>
						<CalendarField
							showClearButton
							wrapperProps={{
								className:
									'grid grid-cols-subgrid col-span-full justify-start align-baseline gap-x-4',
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
								className: '!shrink-0 flex items-center',
							}}
						/>
					</div>
					<InputErrorWrapper>
						{fields.plannedStartTime.errors ? (
							<ErrorList
								id={fields.plannedStartTime.id}
								errors={fields.plannedStartTime.errors}
							/>
						) : null}
						{fields.plannedEndTime.errors ? (
							<ErrorList
								id={fields.plannedEndTime.id}
								errors={fields.plannedEndTime.errors}
							/>
						) : null}
					</InputErrorWrapper>

					<div className="flex justify-end gap-4">
						<Button
							type="button"
							variant="default"
							onClick={() => navigate(`../?workshop=${workshop.id}`)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={isPending}>
							Add Session <Spinner active={isLoading} className="size-4" />
						</Button>
					</div>
				</Form>
			</DialogContent>
		</Dialog>
	)
}
