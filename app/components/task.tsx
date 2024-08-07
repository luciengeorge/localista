import {Status, type Task as TaskType, type User} from '@prisma/client'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useState} from 'react'
import {TaskForm} from '~/routes/tasks+/__task_form'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {DashboardSquareEditIcon} from './icons/dashboard_sqaure_edit_icon'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'
import {TableCell, TableRow} from './ui/table'

export function Task({
	task,
	eventId,
	userId,
}: {
	task: Pick<TaskType, 'id' | 'name' | 'status' | 'eventId'> & {
		dueDate: string
		user: Pick<User, 'name' | 'id'>
	}
	eventId: string
	userId: string
}) {
	const [open, setOpen] = useState(false)
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

	return (
		<TableRow key={task.id}>
			<TableCell>{task.name}</TableCell>
			<TableCell>{format(task.dueDate, 'MMM do, yyyy')}</TableCell>
			<TableCell>{task.user.name}</TableCell>
			<TableCell>
				<Badge
					variant={
						task.status === Status.NOT_STARTED
							? 'default'
							: task.status === Status.IN_PROGRESS
								? 'warning'
								: 'success'
					}
				>
					{capitalCase(task.status).toUpperCase()}
				</Badge>
			</TableCell>
			<TableCell align="right">
				{task.user.id === userId ? (
					<>
						<Dialog open={open} onOpenChange={setOpen}>
							<DialogTrigger asChild>
								<Button variant="link">
									<EditIcon />
								</Button>
							</DialogTrigger>
							<DialogContent>
								<DialogHeader className="flex-row items-center gap-3">
									<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
										<DashboardSquareEditIcon
											className="size-6 text-primary"
											aria-hidden="true"
										/>
									</div>
									<DialogTitle>Edit your task</DialogTitle>
								</DialogHeader>
								<TaskForm eventId={eventId} task={task} setOpen={setOpen} />
							</DialogContent>
						</Dialog>
						<Button
							type="button"
							variant="linkDestructive"
							onClick={() => setDeleteDialogOpen(true)}
							className="px-0"
						>
							<TrashIcon />
						</Button>
						<ConfirmDeleteDialog
							open={deleteDialogOpen}
							setOpen={setDeleteDialogOpen}
							resource="task"
							id={task.id}
							path={`/tasks/${task.id}/delete`}
						/>
					</>
				) : null}
			</TableCell>
		</TableRow>
	)
}
