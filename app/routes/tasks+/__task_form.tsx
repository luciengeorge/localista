import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Status} from '@prisma/client'
import {type ActionFunctionArgs, json} from '@remix-run/node'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {add, isEqual, isFuture, startOfDay} from 'date-fns'
import {useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {ErrorList, Field} from '~/components/forms'
import {Label} from '~/components/label'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {Calendar} from '~/components/ui/calendar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'
import {createToastHeaders} from '~/utils/toast.server'

export const TaskFormSchema = z.object({
	id: z.string().optional(),
	name: z.string(),
	dueDate: z
		.date()
		.refine(
			date =>
				isFuture(date) || isEqual(startOfDay(date), startOfDay(Date.now())),
			{
				message: 'Due date must be in the future',
			},
		),
	status: z.nativeEnum(Status),
	eventId: z.string(),
})

export const action = serverOnly$(
	async ({request, params}: ActionFunctionArgs) => {
		const {user, client} = await requireUser(request)
		const formData = await validatePostRequest(request)
		const eventId = params.eventId

		const event = eventId
			? await prisma.event.findUnique({
					where: {id: eventId, clientId: client.id},
					select: {id: true},
				})
			: null
		invariantResponse((eventId && event) || !eventId, 'Event not found', {
			status: 404,
		})

		const submission = await parseWithZod(formData, {
			schema: TaskFormSchema.transform(async (data, ctx) => {
				const event = await prisma.event.findUnique({
					where: {id: eventId || data.eventId},
					select: {id: true},
				})
				if (!event?.id) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Event not found',
						path: [''],
					})
					return z.NEVER
				}

				return {
					...data,
					id: data.id || '__new_task__',
					userId: user.id,
					eventId: eventId ? event.id : data.eventId,
				}
			}),
			async: true,
		})

		if (submission.status !== 'success') {
			return json(
				{
					status: submission.status,
					result: submission.reply(),
				} as const,
				{
					status: submission.status === 'error' ? 400 : 200,
				},
			)
		}

		const {id, ...data} = submission.value

		await prisma.task.upsert({
			where: {id},
			create: data,
			update: data,
		})

		return json(
			{
				status: 'success',
				result: submission.reply({resetForm: true}),
			} as const,
			{
				status: 200,
				headers: await createToastHeaders({
					status: 'success',
					description: `Task ${id === '__new_task__' ? 'created' : 'updated'} successfully`,
				}),
			},
		)
	},
)

export function TaskForm({
	task,
	eventId,
	setOpen,
}: {
	task?: Omit<z.infer<typeof TaskFormSchema>, 'dueDate'> & {dueDate: string}
	eventId: string
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const fetcher = useFetcher<typeof action>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(TaskFormSchema),
		lastResult: fetcher.data?.result,
		defaultValue: {
			...task,
			status: task?.status || Status.NOT_STARTED,
			eventId: task?.eventId || eventId,
			dueDate: task?.dueDate || add(new Date(), {days: 1}).toISOString(),
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TaskFormSchema})
		},
	})
	const dueDateField = useInputControl(fields.dueDate)
	const statusField = useInputControl(fields.status)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		if (fetcher.state === 'idle' && fetcher.data?.status === 'success') {
			setOpen(false)
		}
	}, [fetcher.data?.status, fetcher.state, setOpen])

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={task?.id ? `/tasks/${task.id}` : `/events/${eventId}/tasks/new`}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<Field
				inputProps={getInputProps(fields.name, {type: 'text'})}
				labelProps={{children: 'Name', htmlFor: fields.name.id}}
				errors={fields.name.errors}
			/>
			{task?.id ? (
				<input {...getInputProps(fields.id, {type: 'hidden'})} />
			) : null}
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
			<input {...getInputProps(fields.dueDate, {type: 'hidden'})} />
			<Label htmlFor={fields.dueDate.id}>Due Date</Label>
			<Calendar
				mode="single"
				className="rounded-md border shadow w-full [&>.flex]:w-full mt-2"
				selected={
					dueDateField.value
						? new Date(dueDateField.value)
						: add(new Date(), {days: 1})
				}
				onSelect={value => {
					dueDateField.change(value?.toISOString())
				}}
				disabled={date => date < startOfDay(new Date())}
			/>
			<div className="min-h-[32px] px-4 pb-3 pt-1">
				<ErrorList errors={fields.dueDate.errors} />
			</div>
			<input {...getInputProps(fields.status, {type: 'hidden'})} />

			<Label htmlFor={fields.status.id}>Status</Label>
			<div className="mt-2">
				<Select
					onValueChange={statusField.change}
					defaultValue={statusField.value}
				>
					<SelectTrigger>
						<SelectValue placeholder="Status" />
					</SelectTrigger>
					<SelectContent>
						{Object.entries(Status).map(([key, value]) => (
							<SelectItem
								className="text-secondary-950 group"
								value={value}
								key={value}
							>
								<div className="flex items-center gap-4">
									<span className="text-secondary-950">{capitalCase(key)}</span>
								</div>
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="min-h-[32px] px-4 pb-3 pt-1">
				<ErrorList errors={fields.status.errors} />
			</div>
			<ErrorList errors={form.errors} />
			<Button className="w-full relative" disabled={isPending}>
				<span>{task?.id ? 'Edit task' : 'Create Task'}</span>
				<Spinner
					active={isLoading}
					className="absolute right-3 inset-y-0 h-full"
				/>
			</Button>
		</fetcher.Form>
	)
}
