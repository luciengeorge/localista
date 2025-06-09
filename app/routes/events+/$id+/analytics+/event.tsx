import NumericalMetricCard from '@/components/numerical_metric_card'
import SearchableListDialog from '@/components/ui/searchable_list_dialog'
import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {
	calculateMedianTimeSpent,
	secondsToDhm,
} from '@/utils/date-time/date-time'
import {calculateMedianTimeSpentAtEvent} from '@/utils/events/events.server'
import {cn} from '@/utils/misc/misc'
import {handleNaN} from '@/utils/misc/numbers'
import {invariantResponse} from '@epic-web/invariant'
import {ChartLineData01Icon, type HugeiconsProps} from '@hugeicons/react'
import {ReviewStatus, Rsvp} from '@prisma/client'
import {differenceInSeconds} from 'date-fns'
import React, {useState, type ReactNode} from 'react'
import {type Route} from './+types/event'

export const handle = {
	breadcrumb: 'general',
}

export async function loader({request, params}: Route.LoaderArgs) {
	try {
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
				cancelledAt: true,
				waitlistEnabledAt: true,
				type: true,
				_count: {
					select: {
						guests: {
							where: {
								OR: [
									{
										event: {waitlistEnabledAt: {not: null}},
										reviewStatus: ReviewStatus.APPROVED,
									},
									{event: {waitlistEnabledAt: null}},
								],
							},
						},
					},
				},
			},
		})
		invariantResponse(event, 'Event not found', {status: 404})

		const guests = (
			await prisma.guest.findMany({
				where: {eventId: eventId},
				select: {
					id: true,
					scans: {
						distinct: ['userId', 'guestId'],
						select: {
							user: {
								select: {
									id: true,
									firstName: true,
									lastName: true,
								},
							},
							guestId: true,
						},
						where: {
							user: {clientId: client.id},
						},
						orderBy: {
							scannedAt: 'asc',
						},
					},
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					rsvp: true,
					rsvpedAt: true,
					eventCheckIns: {
						select: {
							checkedInAt: true,
							checkedOutAt: true,
						},
					},
				},
			})
		).map(guest => ({
			...guest,
			timeSpentAtEvent: guest.eventCheckIns.reduce(
				(acc, curr) =>
					acc +
					(curr.checkedInAt && curr.checkedOutAt
						? differenceInSeconds(curr.checkedOutAt, curr.checkedInAt)
						: 0),
				0,
			),
		}))

		const medianTimeSpentAtEvent = calculateMedianTimeSpentAtEvent(guests)
		const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
		const rsvpedYesCount = rsvpedGuests.filter(
			guest => guest.rsvp === Rsvp.YES,
		).length

		const medianTimeToRsvp = event.campaignSentAt
			? calculateMedianTimeSpent(
					rsvpedGuests.map(g =>
						differenceInSeconds(g.rsvpedAt!, event.campaignSentAt!),
					),
				)
			: null

		const totalGuestsAttended = guests.filter(
			guest => guest.eventCheckIns.length > 0,
		).length

		const totalWalkIns = guests.filter(
			guest => guest.eventCheckIns.length > 0 && !guest.rsvpedAt,
		).length

		const attendanceNumber = guests.filter(
			guest => guest.eventCheckIns.length > 0,
		).length
		const noShowNumber = guests.filter(
			guest =>
				guest.rsvp === Rsvp.YES &&
				guest.rsvpedAt &&
				guest.eventCheckIns.length === 0,
		).length
		const attendanceRate = Math.round(
			handleNaN(attendanceNumber / rsvpedYesCount) * 100,
		)
		const noShowRate = Math.round(
			handleNaN(noShowNumber / rsvpedYesCount) * 100,
		)

		return {
			event,
			guests,
			medianTimeToRsvp,
			rsvpedYesCount,
			medianTimeSpentAtEvent,
			totalWalkIns,
			totalGuestsAttended,
			noShowNumber,
			noShowRate,
			attendanceNumber,
			attendanceRate,
		}
	} catch (error) {
		console.error(error)
		throw error
	}
}

export function MetricsGroup({
	title,
	icon,
	children,
	className,
	containerClassName,
	grid = true,
}: {
	title: string
	icon?: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	children: ReactNode
	className?: string
	containerClassName?: string
	grid?: boolean
}) {
	return (
		<div
			className={cn(
				'rounded-xl border bg-accent p-2 sm:p-6 sm:pt-4',
				className,
			)}
		>
			<div className="mb-2 flex items-center justify-between">
				<h3>{title}</h3>
				{icon
					? React.createElement(icon, {
							className: 'size-4 sm:size-6',
						})
					: null}
			</div>
			<div
				className={cn(
					grid
						? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
						: 'flex flex-col',
					'gap-4',
					containerClassName,
				)}
			>
				{children}
			</div>
		</div>
	)
}

export default function Analytics({loaderData}: Route.ComponentProps) {
	const {
		event,
		guests,
		medianTimeToRsvp,
		rsvpedYesCount,
		medianTimeSpentAtEvent,
		totalWalkIns,
		totalGuestsAttended,
		noShowNumber,
		noShowRate,
		attendanceNumber,
		attendanceRate,
	} = loaderData
	const [guestTimeSpentDialogOpen, setGuestTimeSpentDialogOpen] =
		useState(false)

	return (
		<MetricsGroup title="General" icon={ChartLineData01Icon}>
			<NumericalMetricCard
				title="Total RSVP'd Going"
				value={rsvpedYesCount}
				className="col-span-1"
				infoText="Number of guests who RSVPd as Going"
				variant="compact"
			/>

			<NumericalMetricCard
				title="Median time to RSVP"
				value={
					medianTimeToRsvp ? secondsToDhm(medianTimeToRsvp, true) : undefined
				}
				className="col-span-1"
				infoText="Median time taken by guests to RSVP after receiving the event invite"
				variant="compact"
			/>

			<NumericalMetricCard
				title="Total Checked In"
				value={totalGuestsAttended}
				className="col-span-1"
				infoText="Total number of guests + walk-ins that were checked in to the event"
				variant="compact"
			/>

			<NumericalMetricCard
				title="Attendance Rate"
				value={`${attendanceRate}%`}
				secondaryValue={attendanceNumber}
				className="col-span-1"
				infoText="Percentage of RSVP'd guests checked in to the event"
				variant="compact"
			/>

			<NumericalMetricCard
				title="No Shows"
				value={`${noShowRate}%`}
				secondaryValue={noShowNumber}
				className="col-span-1"
				infoText="Percentage + total number of guests who RSVPd as Going but did not check in to the event"
				variant="compact"
			/>

			<NumericalMetricCard
				title="Total Walk-Ins"
				value={totalWalkIns}
				className="col-span-1"
				infoText="Total number of walk-in guests that were not previously on the guestlist / had not RSVPd"
				variant="compact"
			/>

			<SearchableListDialog
				title="Time spent by Guest"
				description={`Median - ${secondsToDhm(medianTimeSpentAtEvent ?? 0)}`}
				open={guestTimeSpentDialogOpen}
				setOpen={setGuestTimeSpentDialogOpen}
				options={guests
					.sort((a, b) => b.timeSpentAtEvent - a.timeSpentAtEvent)
					.map(g => ({
						value: `${g.contact.firstName} ${g.contact.lastName}`,
						badge: {
							label: secondsToDhm(g.timeSpentAtEvent),
							className:
								medianTimeSpentAtEvent &&
								g.timeSpentAtEvent > medianTimeSpentAtEvent + 3600
									? 'bg-green-200 text-green-800'
									: medianTimeSpentAtEvent &&
										  g.timeSpentAtEvent <
												Math.max(900, medianTimeSpentAtEvent - 3600)
										? 'bg-red-200 text-red-800'
										: 'bg-gray-200 text-gray-800',
						},
						link: {
							to: `/events/${event.id}/guests/${g.id}`,
							newTab: true,
						},
					}))}
				optionNoun="guest"
			/>

			<NumericalMetricCard
				title="Median time spent"
				value={secondsToDhm(medianTimeSpentAtEvent ?? 0, true)}
				className="col-span-1"
				onViewMore={() => setGuestTimeSpentDialogOpen(true)}
				viewMoreText="View by Guest"
				infoText="Median time spent by guests at the event"
				variant="compact"
			/>
		</MetricsGroup>
	)
}
