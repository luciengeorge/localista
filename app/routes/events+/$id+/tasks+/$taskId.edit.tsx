import {invariantResponse} from '@epic-web/invariant'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {useLoaderData, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {DashboardSquareAddIcon} from '~/components/icons/dashboard_square_add_icon'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {action, TaskForm} from '~/routes/tasks+/__task_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export {action}

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)
	const taskId = params.taskId
	invariantResponse(taskId, 'Task ID is required', {status: 400})

	const task = await prisma.task.findUnique({
		where: {id: taskId},
		select: {id: true, name: true, dueDate: true, status: true, eventId: true},
	})
	invariantResponse(task, 'Task not found', {status: 404})

	return {task}
})

export default function EditTask() {
	const {task} = useLoaderData<typeof loader>()
	const [open, setOpen] = useState(false)
	const navigate = useNavigate()
	const onOpenChange = (value: boolean) => {
		setOpen(value)
		if (!value) {
			setTimeout(() => navigate(`/events/${task.eventId}`), 200)
		}
	}

	useEffect(() => {
		setOpen(true)
	}, [])

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader className="flex-row items-center gap-3">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
						<DashboardSquareAddIcon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<DialogTitle>Create a new task</DialogTitle>
				</DialogHeader>
				<TaskForm eventId={task.eventId} task={task} />
			</DialogContent>
		</Dialog>
	)
}
