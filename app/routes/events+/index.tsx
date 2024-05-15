import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {AddEvent} from '~/components/icons/add_event'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {prisma} from '~/utils/db.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const client = await requireClient(request)

	const events = await prisma.event.findMany({
		where: {clientId: client.id},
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
						<AddEvent className="mx-auto w-24 h-24" />
						<span className="text-center">Create your first event now</span>
					</Link>
				</div>
			) : (
				<ul>
					{events.map(event => (
						<li key={event.id}>{event.title}</li>
					))}
				</ul>
			)}
		</div>
	)
}
