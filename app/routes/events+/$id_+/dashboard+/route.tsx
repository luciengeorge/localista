import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon} from '@hugeicons/react'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {H1} from '~/components/h1'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	return [
		{
			title: `${data?.event ? data.event.title + ' Dashboard' : 'Not Found'} | Localista`,
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/dashboard`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const user = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true, title: true, clientId: true},
	})

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId},
		select: {
			rsvp: true,
			rsvpedAt: true,
			eventCheckIns: true,
		},
	})

	const inviteSendoutDate = new Date()
	const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
	const averageRsvpDate = new Date(
		Math.round(
			rsvpedGuests.reduce((acc, curr) => acc + curr.rsvpedAt!.getTime(), 0) /
				rsvpedGuests.length,
		),
	)
	const averageTimeToRsvp =
		averageRsvpDate.getTime() - inviteSendoutDate.getTime() // ? ms

	invariantResponse(event, 'Event not found', {status: 404})

	if (user.client.id !== event.clientId) {
		return await redirectWithToast(
			`events/p/${eventId}`,
			{
				status: 'error',
				description: 'No Permission',
			},
			{status: 403},
		)
	}

	return {eventId, event}
}

export default function Dashbaord() {
	const {eventId} = useLoaderData<typeof loader>()

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between mt-3">
				<Link to={`/events/${eventId}`} className="flex items-center gap-1">
					<ArrowLeft01Icon className="size-4" />
					<span>back to event</span>
				</Link>
			</div>
			<H1 className="mb-3">Dashboard</H1>
			{/* <Outlet /> */}
			<div className="grid grid-cols-1 md:grid-cols-6"></div>
		</div>
	)
}
