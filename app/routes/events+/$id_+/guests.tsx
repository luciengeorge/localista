import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs, json} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const id = params.id
	invariantResponse(id, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			guests: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return json({event})
}

export default function Guests() {
	const {event} = useLoaderData<typeof loader>()
	const guests = event.guests

	return (
		<div>
			<h1>{guests.length > 0 ? 'Your Guests' : 'Pick your guest list'}</h1>
		</div>
	)
}
