import {Link} from '@remix-run/react'
import {type LoaderReturnType as EventLoaderReturnType} from '~/routes/events+/$id'
import {DashboardSquareAddIcon} from './icons/dashboard_square_add_icon'
import {Task} from './task'
import {buttonVariants} from './ui/button'
import {Table, TableBody, TableHead, TableHeader, TableRow} from './ui/table'

export function Tasks({
	event,
}: {
	event: Awaited<EventLoaderReturnType>['event']
}) {
	return (
		<div className="border p-6 rounded-lg flex flex-col gap-10">
			<div className="flex items-center justify-between">
				<h3 className="shrink-0">My Tasks</h3>
				{event.tasks.length > 0 ? (
					<Link
						to="./tasks/new"
						className={buttonVariants({variant: 'primary'})}
					>
						New task
					</Link>
				) : null}
			</div>
			{event.tasks.length > 0 ? (
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						<Table className="table-spacing w-full border-collapse">
							<TableHeader>
								<TableRow>
									<TableHead className="th" scope="col">
										Name
									</TableHead>
									<TableHead className="th" scope="col">
										Due Date
									</TableHead>
									<TableHead className="th" scope="col">
										Owner
									</TableHead>
									<TableHead className="th" scope="col">
										Status
									</TableHead>
									<TableHead className="th" scope="col">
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
					</div>
				</div>
			) : (
				<div className="flex flex-col items-center justify-center">
					<div className="flex flex-col items-center justify-center bg-white/50 gap-6 p-20 rounded-xl shadow-sm border w-full md:w-1/2 lg:w-1/3">
						<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
							<DashboardSquareAddIcon
								className="size-10 text-primary"
								aria-hidden="true"
							/>
						</div>
						<Link to="./tasks/new">Add a new task now</Link>
					</div>
				</div>
			)}
		</div>
	)
}
