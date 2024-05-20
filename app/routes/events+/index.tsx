import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {EventRow} from '~/components/event_row.tsx'
import {CalendarAddIcon} from '~/components/icons/calendar_add_icon'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {prisma} from '~/utils/db.server.ts'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)

	const events = await prisma.event.findMany({
		where: {clientId: client.id},
		omit: {
			createdAt: true,
			updatedAt: true,
			clientId: true,
			additionalLink: true,
		},
	})

	return json({events})
}

export default function Events() {
	const {events} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col h-full">
			<div className="sm:flex sm:items-center">
				<div className="sm:flex-auto">
					<h2 className="heading">Events</h2>
				</div>
				<div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
					<Link
						to="./new"
						className="block rounded-md bg-primary-600 px-3 py-2 text-center text-sm font-semibold !text-white shadow-sm hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
					>
						Add Event
					</Link>
				</div>
			</div>
			{events.length === 0 ? (
				<div className="grow flex flex-col items-center justify-center gap-10">
					<h3>You don't have any events yet</h3>
					<Link
						to="./new"
						className="group flex flex-col items-center justify-center gap-4"
					>
						<CalendarAddIcon className="mx-auto w-24 h-24" />
						<span className="text-center">Create your first event now</span>
					</Link>
				</div>
			) : (
				<div className="mt-8 flow-root px-4 sm:px-6 lg:px-8">
					<div className="-mx-4 -my-2 sm:-mx-6 lg:-mx-8">
						<div className="inline-block min-w-full py-2 align-middle">
							<table className="min-w-full border-separate border-spacing-0">
								<thead>
									<tr>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-4 pr-3 backdrop-blur backdrop-filter sm:pl-6 lg:pl-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Title
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Live
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 hidden border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter lg:table-cell px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Start Time
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											End Time
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Timezone
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Max Capacity
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Public Guest List
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 backdrop-blur backdrop-filter px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-secondary-950"
										>
											Guest List Approval
										</th>
										<th
											scope="col"
											className="sticky top-0 z-10 border-b border-secondary-100 bg-secondary-100 bg-opacity-75 pl-3 pr-4 backdrop-blur backdrop-filter sm:pr-6 lg:pr-8 px-3 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500"
										>
											<span className="sr-only">Edit</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{events.map((event, index) => (
										<EventRow
											key={event.id}
											event={event}
											index={index}
											total={events.length}
										/>
									))}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
		</div>
	)
}
