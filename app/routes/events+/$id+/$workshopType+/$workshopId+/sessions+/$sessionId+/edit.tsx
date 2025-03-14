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
import {useLoaderData, useLocation, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {CalendarField, Form} from '~/components/forms'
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
import {WorkshopTypeSchema} from '../../../route'

export const WorkshopSessionEditSchema = z.object({
	hostId: z.string().nullable().optional(),
	plannedStartTime: z.string().nullable().optional(),
	plannedEndTime: z.string().nullable().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const {sessionId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)

	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {
			id: sessionId,
			workshop: {event: {clientId}},
		},
		select: {
			id: true,
			workshop: {
				select: {
					id: true,
					eventId: true,
					type: true,
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const submission = parseWithZod(formData, {
		schema: WorkshopSessionEditSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{status: 'error', result: submission.reply()},
			{
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Error updating workshop session',
				}),
			},
		)
	}

	const sessionInfo = submission.value

	await prisma.workshopSession
		.update({where: {id: sessionId}, data: sessionInfo})
		.catch(async () => {
			return data(
				{status: 'error', result: submission.reply()},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: 'Error updating workshop session',
					}),
				},
			)
		})

	return await redirectWithToast(
		`/events/${session.workshop.eventId}/${type}/${session.workshop.id}/sessions/${session.id}`,
		{
			status: 'success',
			description: `Workshop session updated`,
		},
	)
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {sessionId, workshopType} = params
	const type = WorkshopTypeSchema.parse(workshopType)

	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {
			id: sessionId,
			workshop: {event: {clientId}},
		},
		select: {
			id: true,
			startedAt: true,
			endedAt: true,
			hostId: true,
			plannedStartTime: true,
			plannedEndTime: true,
			workshop: {
				select: {
					id: true,
					eventId: true,
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const sessionStarted = session.startedAt !== null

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
		session,
		clientUsers,
		sessionStarted,
		type,
	}
}

export default function SessionEdit() {
	const navigate = useNavigate()
	const {session, sessionStarted, clientUsers, type} =
		useLoaderData<typeof loader>()
	const {pathname} = useLocation()
	const [open, setOpen] = useState(true)
	const [form, fields] = useForm({
		id: `event-${type}-session-form-${session.id}`,
		constraint: getZodConstraint(WorkshopSessionEditSchema),
		defaultValue: {
			hostId: session.hostId,
			plannedStartTime: session.plannedStartTime?.toISOString() ?? null,
			plannedEndTime: session.plannedEndTime?.toISOString() ?? null,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {
				schema: WorkshopSessionEditSchema,
			})
		},
	})

	const plannedStartTime = useInputControl(fields.plannedStartTime)
	const plannedEndTime = useInputControl(fields.plannedEndTime)
	const hostId = useInputControl(fields.hostId)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		setOpen(
			!!pathname.match(
				/^\/events\/(?<eventId>\w+)\/(?<workshopType>\w+)\/(?<workshopId>\w+)\/sessions\/(?<sessionId>\w+)\/edit\/?/,
			),
		)
	}, [open, pathname])

	return (
		<ResponsiveDialog
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate(
						`/events/${session.workshop.eventId}/${type}/${session.workshop.id}/sessions/${session.id}`,
					)
				}
			}}
		>
			<ResponsiveDialogContent forceMount>
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<Clock01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>Edit session</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
					</div>
				</div>
				<Form method="POST" {...getFormProps(form)} className="space-y-6">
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

					{!sessionStarted ? (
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
										plannedStartTime.change(
											date ? date.toISOString() : undefined,
										)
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
					) : null}

					<div className="flex flex-row-reverse justify-start gap-4">
						<Button type="submit" disabled={isPending}>
							Save <Spinner active={isLoading} className="size-4" />
						</Button>
						<Button
							type="button"
							variant="default"
							onClick={() =>
								navigate(
									`/events/${session.workshop.eventId}/${type}/${session.workshop.id}/sessions/${session.id}`,
								)
							}
						>
							Cancel
						</Button>
					</div>
				</Form>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
