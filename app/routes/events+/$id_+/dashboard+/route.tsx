import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {H1} from '~/components/h1'
import {Card, CardContent, CardHeader} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {formatTimeDuration} from '~/utils/misc'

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
		select: {
			id: true,
			title: true,
			clientId: true,
			campaignSentAt: true,
			endDate: true,
		},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	const eventFinished = new Date() > event.endDate

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId},
		select: {
			rsvp: true,
			rsvpedAt: true,
			eventCheckIns: true,
		},
	})

	const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
	const rsvpNumber = rsvpedGuests.length
	const averageRsvpDate = new Date(
		Math.round(
			rsvpedGuests.reduce((acc, curr) => acc + curr.rsvpedAt!.getTime(), 0) /
				rsvpedGuests.length,
		),
	)
	const averageTimeToRsvp =
		averageRsvpDate.getTime() -
		(event.campaignSentAt?.getTime() ?? new Date().getTime()) // ? ms

	const rsvpRate = Math.round((rsvpNumber / guests.length) * 100)

	const attendedNumber = guests.filter(
		guest => guest.eventCheckIns.length > 0,
	).length

	const noShowNumber = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length === 0,
	).length
	const noShowRate = Math.round((noShowNumber / guests.length) * 100)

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

	return {
		eventId,
		event,
		averageTimeToRsvp,
		rsvpNumber,
		rsvpRate,
		attendedNumber,
		noShowNumber,
		noShowRate,
		eventFinished,
	}
}

export default function Dashbaord() {
	const {
		event,
		eventId,
		averageTimeToRsvp,
		rsvpRate,
		eventFinished,
		noShowNumber,
		noShowRate,
		rsvpNumber,
		attendedNumber,
	} = useLoaderData<typeof loader>()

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
			<div className="grid grid-cols-1 md:grid-cols-6 gap-2 md:gap-4">
				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">Average Time To RSVP</CardHeader>
					<CardContent>
						{event.campaignSentAt ? (
							<p className="text-3xl text-primary">
								{formatTimeDuration(averageTimeToRsvp)}
							</p>
						) : (
							<p className="text-gray-500">Campaign not sent out yet</p>
						)}
					</CardContent>
				</Card>

				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">RSVP Rate</CardHeader>
					<CardContent>
						{event.campaignSentAt ? (
							<p className="text-3xl text-primary">{rsvpRate}%</p>
						) : (
							<p className="text-gray-500">Campaign not sent out yet</p>
						)}
					</CardContent>
				</Card>

				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">No Show Number</CardHeader>
					<CardContent>
						{eventFinished ? (
							<p className="text-3xl text-primary">{noShowNumber}</p>
						) : (
							<p className="text-gray-500">Event not finished yet</p>
						)}
					</CardContent>
				</Card>

				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">No Show Rate</CardHeader>
					<CardContent>
						{eventFinished ? (
							<p className="text-3xl text-primary">{noShowRate}%</p>
						) : (
							<p className="text-gray-500">Event not finished yet</p>
						)}
					</CardContent>
				</Card>

				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">Rsvp'ed / Attended</CardHeader>
					<CardContent>
						{eventFinished ? (
							<p className="text-3xl text-primary">
								{rsvpNumber} / {attendedNumber}
							</p>
						) : (
							<p className="text-gray-500">Event not finished yet</p>
						)}
					</CardContent>
				</Card>

				<Card className="col-span-2 shadow">
					<CardHeader className="text-base">Total Attendance</CardHeader>
					<CardContent>
						{eventFinished ? (
							<p className="text-3xl text-primary">{attendedNumber}</p>
						) : (
							<p className="text-gray-500">Event not finished yet</p>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
