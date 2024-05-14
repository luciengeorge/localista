import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {Link} from '@remix-run/react'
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
	return (
		<div>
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
		</div>
	)
}
