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
import {capitalCase} from 'change-case'
import pluralize from 'pluralize'
import {useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {CalendarField, ErrorList, Form, WarningList} from '~/components/forms'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {Label} from '~/components/ui/label'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from '~/components/ui/responsive-dialog'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {useIsPending} from '~/hooks/use-is-pending'
import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {WorkshopTypeSchema} from '../../route'

export const WorkshopSessionCreateSchema = z.object({
	workshopId: z.string(),
	hostId: z.string().nullable().optional(),
	plannedStartTime: z.string().nullable().optional(),
	plannedEndTime: z.string().nullable().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const {workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)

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
			id: true,
		},
	})

	invariantResponse(event, 'Event not found', {status: 404})
	const eventId = event.id

	const submission = parseWithZod(formData, {
		schema: WorkshopSessionCreateSchema,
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
		`/events/${eventId}/${type}/${workshop.id}/sessions/${workshopSession.id}`,
		{
			status: 'success',
			description: `${capitalCase(pluralize.singular(type))} session created`,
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
			event: {
				select: {
					startDate: true,
					endDate: true,
				},
			},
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

const validateSessionTime = (
	timeString: string | undefined,
	timeType: 'start' | 'end',
	eventStart: Date,
	eventEnd: Date,
) => {
	if (!timeString) return []

	const time = new Date(timeString).getTime()
	const warnings = []

	if (time < eventStart.getTime()) {
		warnings.push(
			`Warning, chosen session ${timeType} time is before the event start time`,
		)
	} else if (time > eventEnd.getTime()) {
		warnings.push(
			`Warning, chosen session ${timeType} time is after the event end time`,
		)
	}

	return warnings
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

	const eventStartTime = workshop.event.startDate
	const eventEndTime = workshop.event.endDate
	const plannedStartTimeControl = useInputControl(fields.plannedStartTime)
	const plannedEndTimeControl = useInputControl(fields.plannedEndTime)

	const startTimeWarnings = validateSessionTime(
		plannedStartTimeControl.value,
		'start',
		eventStartTime,
		eventEndTime,
	)
	const endTimeWarnings = validateSessionTime(
		plannedEndTimeControl.value,
		'end',
		eventStartTime,
		eventEndTime,
	)

	const hostId = useInputControl(fields.hostId)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<ResponsiveDialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					setOpen(false)
					navigate(`../?workshop=${workshop.id}`)
				}
			}}
		>
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<Clock01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>Add a session</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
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
								value: plannedStartTimeControl.value,
								onChange: e => plannedStartTimeControl.change(e.target.value),
							}}
							calendarProps={{
								mode: 'single',
								selected: plannedStartTimeControl.value
									? new Date(plannedStartTimeControl.value)
									: undefined,
								onSelect: date => {
									plannedStartTimeControl.change(
										date ? date.toISOString() : undefined,
									)
								},
								dateField: plannedStartTimeControl,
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
								value: plannedEndTimeControl.value,
								onChange: e => plannedEndTimeControl.change(e.target.value),
							}}
							calendarProps={{
								mode: 'single',
								selected: plannedEndTimeControl.value
									? new Date(plannedEndTimeControl.value)
									: undefined,
								onSelect: date => {
									plannedEndTimeControl.change(
										date ? date.toISOString() : undefined,
									)
								},
								dateField: plannedEndTimeControl,
							}}
							labelProps={{
								htmlFor: fields.plannedEndTime.id,
								children: 'Ends',
								className: '!shrink-0 flex items-center',
							}}
						/>
					</div>
					<InputErrorWrapper>
						<WarningList
							id={fields.plannedStartTime.id}
							warnings={startTimeWarnings}
						/>
						<WarningList
							id={fields.plannedEndTime.id}
							warnings={endTimeWarnings}
						/>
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
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
