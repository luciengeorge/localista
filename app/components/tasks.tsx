import {DialogTitle} from '@headlessui/react'
import {useState} from 'react'
import {type LoaderReturnType as EventLoaderReturnType} from '~/routes/events+/$id'
import {TaskForm} from '~/routes/tasks+/__task_form'
import {DashboardSquareAddIcon} from './icons/dashboard_square_add_icon'
import {Task} from './task'
import {Button} from './ui/button'
import {Dialog, DialogContent, DialogHeader} from './ui/dialog'
import {Table, TableBody, TableHead, TableHeader, TableRow} from './ui/table'

export function Tasks({
	event,
}: {
	event: Awaited<ReturnType<Awaited<EventLoaderReturnType>['json']>>['event']
}) {
	const [open, setOpen] = useState(false)
	return (
		<>
			<div className="flex items-center justify-between">
				<h3 className="shrink-0">My Tasks</h3>
				{event.tasks.length > 0 ? (
					<Button onClick={() => setOpen(true)}>New task</Button>
				) : null}
			</div>
			{event.tasks.length > 0 ? (
				<Table className="bg-white/50 p-2 rounded-xl">
					<TableHeader>
						<TableRow>
							<TableHead>Name</TableHead>
							<TableHead>Due Date</TableHead>
							<TableHead>Owner</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>
								<div className="sr-only">actions</div>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{event.tasks.map(task => (
							<Task
								key={task.id}
								task={task}
								eventId={event.id}
								userId={task.user.id}
							/>
						))}
					</TableBody>
				</Table>
			) : (
				<div className="flex flex-col items-center justify-center">
					<div className="flex flex-col items-center justify-center bg-white/50 gap-6 p-20 rounded-xl shadow-sm border w-full md:w-1/2 lg:w-1/3">
						<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
							<DashboardSquareAddIcon
								className="size-10 text-primary"
								aria-hidden="true"
							/>
						</div>
						<Button onClick={() => setOpen(true)}>Add a new task now</Button>
					</div>
				</div>
			)}
			<Dialog open={open} onOpenChange={setOpen}>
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
					<TaskForm eventId={event.id} setOpen={setOpen} />
				</DialogContent>
			</Dialog>
		</>
	)
}
