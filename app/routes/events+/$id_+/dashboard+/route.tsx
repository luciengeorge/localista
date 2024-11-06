import {invariantResponse} from '@epic-web/invariant'
import {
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
import {prisma} from '~/utils/db.server'
import {cn, formatTimeDuration} from '~/utils/misc'

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title + ' dashboard' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title + ' dashboard' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/dashboard`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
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

export default function Dashboard() {
	const {
		event,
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
			<h3 className="text-lg sm:text-xl">
				<Link
					to={`/events/${event.id}`}
					className="flex items-center gap-1 font-semibold text-lg"
				>
					{event.title}
				</Link>
			</h3>
			<H1 className="mb-3">Dashboard</H1>

			<div className="grid grid-cols-12 grid-rows-6 md:h-[1000px] lg:h-[750px] max-w-[1200px] gap-3 !mt-6">
				<Card
					className={cn(
						'shadow transition-opacity rounded-tl-3xl max-sm:rounded-tr-3xl',
						eventFinished
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-7 lg:col-span-6 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-sm lg:text-base z-10">Total Attendance</h3>
						{eventFinished ? (
							<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
								{attendedNumber}
							</p>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<UserGroupIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow transition-opacity sm:rounded-tr-3xl',
						eventFinished
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-5 lg:col-span-6 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !pt-3">
						<h3 className="text-sm lg:text-base z-10">No Show's</h3>
						{eventFinished ? (
							<div className="flex items-center gap-x-8">
								<div className="flex flex-col items-center">
									<h4 className="text-base text-foreground/75 font-normal">
										Total:
									</h4>
									<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
										{noShowNumber}
									</p>
								</div>

								<div className="h-[30px] w-[2px] bg-gray-400/20"></div>

								<div className="flex flex-col items-center">
									<h4 className="text-base text-foreground/75 font-normal">
										Rate:
									</h4>
									<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
										{noShowRate}%
									</p>
								</div>
							</div>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<UserRemove01Icon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow transition-opacity lg:rounded-bl-3xl',
						eventFinished
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-5 lg:col-span-3 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-sm lg:text-base z-10">Invited / RSVP'ed</h3>
						{eventFinished ? (
							<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
								{invitedNumber}{' '}
								<span className="text-foreground text-xl sm:text-2xl lg:text-4xl">
									/
								</span>{' '}
								{rsvpNumber}
							</p>
						) : (
							<p className="text-gray-500 z-10">Event not finished yet</p>
						)}
						<PieChartIcon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow transition-opacity',
						event.campaignSentAt
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-7 lg:col-span-2 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-sm lg:text-base z-10">RSVP Rate</h3>
						{event.campaignSentAt ? (
							<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
								{rsvpRate}%
							</p>
						) : (
							<p className="text-gray-500 z-10">Campaign not sent out yet</p>
						)}
						<MailReply01Icon className="absolute z-0 h-3/4 w-auto max-w-[85%] aspect-square right-3 top-1/2 -translate-y-1/2 text-gray-400 opacity-10" />
					</CardContent>
				</Card>

				<Card
					className={cn(
						'shadow transition-opacity sm:max-lg:rounded-bl-3xl',
						eventFinished
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-7 lg:col-span-3 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-sm lg:text-base z-10">Rsvp'ed / Attended</h3>
						{eventFinished ? (
							<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
								{rsvpNumber}{' '}
								<span className="text-foreground text-xl sm:text-2xl lg:text-4xl">
									/
								</span>{' '}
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
						'shadow transition-opacity rounded-br-3xl max-sm:rounded-bl-3xl',
						event.campaignSentAt
							? 'hover:shadow-primary/50'
							: 'opacity-50 border-2 border-gray-300',
						'col-span-12 sm:col-span-5 lg:col-span-4 lg:row-span-2',
					)}
				>
					<CardContent className="relative h-full flex flex-col items-center justify-center gap-y-4 !p-4">
						<h3 className="text-sm lg:text-base z-10">Average Time To RSVP</h3>
						{event.campaignSentAt ? (
							<p className="text-xl sm:text-2xl lg:text-4xl text-primary">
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
