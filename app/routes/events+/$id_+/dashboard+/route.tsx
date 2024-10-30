import {invariantResponse} from '@epic-web/invariant'
import {
	ArrowLeft01Icon,
	HourglassIcon,
	MailReply01Icon,
	PieChartIcon,
	UserGroupIcon,
	UserRemove01Icon,
} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {H1} from '~/components/h1'
import {Card, CardContent} from '~/components/ui/card'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {cn, formatTimeDuration} from '~/utils/misc'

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
		invitedNumber: guests.length,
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
		invitedNumber,
	} = useLoaderData<typeof loader>()

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between mt-3">
				<Link to={`/events/${eventId}`} className="flex items-center gap-1">
					<ArrowLeft01Icon className="size-4" />
					<span>back to event</span>
				</Link>
			</div>

			<H1>
				<div className="text-primary inline-block">{event.title}</div> |
				Dashboard
			</H1>

			<div className="grid grid-cols-12 md:grid-rows-6 md:h-[750px] gap-3 !mt-6">
				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity rounded-tl-3xl',
						eventFinished ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-6 row-span-2 ',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-base z-10">Total Attendance</h3>
						{eventFinished ? (
							<p className="text-4xl text-primary">{attendedNumber}</p>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<UserGroupIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity rounded-tr-3xl',
						eventFinished ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-6 row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !pt-3">
						<h3 className="text-base z-10">No Show's</h3>
						<div className="flex items-center gap-x-8">
							<div className="flex flex-col items-center">
								<h4 className="text-base text-foreground/75 font-normal">
									Total:
								</h4>
								<p className="text-4xl text-primary">{noShowNumber}</p>
							</div>

							<div className="h-[30px] w-[2px] bg-gray-400/20"></div>

							<div className="flex flex-col items-center">
								<h4 className="text-base text-foreground/75 font-normal">
									Rate:
								</h4>
								<p className="text-4xl text-primary">{noShowRate}%</p>
							</div>
						</div>
						{!eventFinished ? (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						) : null}
						<UserRemove01Icon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity rounded-bl-3xl',
						eventFinished ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-3 row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-base z-10">Invited / RSVP'ed</h3>
						{eventFinished ? (
							<p className="text-4xl text-primary">
								{invitedNumber}{' '}
								<span className="text-foreground text-4xl">/</span> {rsvpNumber}
							</p>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<PieChartIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity',
						event.campaignSentAt ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-2 row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-base z-10">RSVP Rate</h3>
						{event.campaignSentAt ? (
							<p className="text-4xl text-primary">{rsvpRate}%</p>
						) : (
							<p className="text-gray-500 z-10">Campaign not sent out yet</p>
						)}
						<MailReply01Icon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity rounded-bl-3xl',
						eventFinished ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-3 row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-base z-10">Rsvp'ed / Attended</h3>
						{eventFinished ? (
							<p className="text-4xl text-primary">
								{rsvpNumber} <span className="text-foreground text-4xl">/</span>{' '}
								{attendedNumber}
							</p>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<PieChartIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow border-2 border-transparent transition-opacity rounded-br-3xl',
						event.campaignSentAt ? 'hover:shadow-primary/50' : 'opacity-50',
						'col-span-4 row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-base z-10">Average Time To RSVP</h3>
						{event.campaignSentAt ? (
							<p className="text-4xl text-primary">
								{formatTimeDuration(averageTimeToRsvp) || 'N/A'}
							</p>
						) : (
							<p className="text-gray-500 z-10">Campaign not sent out yet</p>
						)}
						<HourglassIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>
			</div>
		</div>
	)
}
