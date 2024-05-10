import {json, type LoaderFunctionArgs} from '@remix-run/node'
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
	return <h1>Events</h1>
}
