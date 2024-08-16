import {Status, type Task as TaskType, type User} from '@prisma/client'
import {Link} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useState} from 'react'
import {cn} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {EditIcon} from './icons/edit_icon'
import {TrashIcon} from './icons/trash_icon'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {TableCell, TableRow} from './ui/table'

export function Task({
	task,
	eventId,
	userId,
}: {
	task: Pick<TaskType, 'id' | 'name' | 'status' | 'eventId' | 'dueDate'> & {
		user: Pick<User, 'name' | 'id'>
	}
	eventId: string
	userId: string
}) {
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
	const initials = task.user.name
		.split(' ')
		.map(name => name[0].toUpperCase())
		.join('')

	return (
		<TableRow key={task.id}>
			<TableCell className="td" data-label="Name" scope="row">
				{task.name}
			</TableCell>
			<TableCell className="td" data-label="Due Date" scope="row">
				{format(task.dueDate, 'MMM do, yyyy')}
			</TableCell>
			<TableCell className="td" data-label="Owner" scope="row">
				<div className="flex items-center justify-center gap-3">
					<div className="size-8 bg-secondary-100 rounded-full flex items-center justify-center shrink-0">
						{initials}
					</div>
					<span>{task.user.name}</span>
				</div>
			</TableCell>
			<TableCell className="td" data-label="Status" scope="row">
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
			<TableCell align="right" className="td" data-label="Actions" scope="row">
				{task.user.id === userId ? (
					<div className="flex items-center justify-end gap-3">
						<Link
							to={`./tasks/${task.id}/edit`}
							className={cn(buttonVariants({variant: 'link'}), 'px-0')}
						>
							<span className="sr-only">edit task</span>
							<EditIcon className="size-5" />
						</Link>
						<Button
							type="button"
							variant="linkDestructive"
							onClick={() => setDeleteDialogOpen(true)}
							className="px-0"
						>
							<span className="sr-only">delete task</span>
							<TrashIcon className="size-5" />
						</Button>
						<ConfirmDeleteDialog
							open={deleteDialogOpen}
							setOpen={setDeleteDialogOpen}
							resource="task"
							id={task.id}
						/>
					</div>
				) : null}
			</TableCell>
		</TableRow>
	)
}
