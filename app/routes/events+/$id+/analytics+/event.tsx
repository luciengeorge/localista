import SalesLeaderboard, {
	type SalespersonLeaderboardData,
} from '@/components/analytics/sales-leaderboard'
import BarChartCard from '@/components/bar_chart_card'
import NumericalMetricCard from '@/components/numerical_metric_card'
import PieChartCard from '@/components/pie_chart_card'
import SearchableListDialog from '@/components/ui/searchable_list_dialog'
import {requireUser} from '@/utils/auth/auth.server'
import {IPAG_BUSINESS_SCHOOL_CLIENT_SLUG} from '@/utils/client/client.server'
import {parseCustomFieldData} from '@/utils/custom-field/custom_field'
import {
	IPAG_DEPARTEMENT_CUSTOM_FIELD_ID,
	IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
	IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID,
	IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID,
} from '@/utils/custom-field/custom_field.server'
import {prisma} from '@/utils/data/db.server'
import {
	calculateMedianTimeSpent,
	secondsToDhm,
} from '@/utils/date-time/date-time'
import {calculateMedianTimeSpentAtEvent} from '@/utils/events/events.server'
import {darkenHexColor, lightenHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {handleNaN} from '@/utils/misc/numbers'
import {invariantResponse} from '@epic-web/invariant'
import {
	ChartLineData01Icon,
	MentoringIcon,
	TeacherIcon,
	UserMultiple02Icon,
	type HugeiconsProps,
} from '@hugeicons/react'
import {differenceInSeconds} from 'date-fns'
import pluralize from 'pluralize'
import React, {useState, type ReactNode} from 'react'
import {EventType, ReviewStatus, Rsvp, WorkshopType} from '~/prisma/client'
import {type Route} from './+types/event'

export const handle = {
	breadcrumb: 'general',
}

export async function loader({request, params}: Route.LoaderArgs) {
	try {
		const {client} = await requireUser(request)
		const eventId = params.id
		invariantResponse(eventId, 'Event ID is required', {status: 400})

		const isIpagClient = client.slug === IPAG_BUSINESS_SCHOOL_CLIENT_SLUG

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
		const ownedEvent = event.type === EventType.OWNED
		const thirdPartyEvent = event.type === EventType.THIRD_PARTY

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

		const meetings = await prisma.meeting.findMany({
			where: {meetingLink: {eventId, user: {clientId: client.id}}},
			select: {
				meetingLink: {
					select: {user: {select: {id: true, firstName: true, lastName: true}}},
				},
			},
		})

		const salesPeopleData: SalespersonLeaderboardData[] = guests.reduce<
			SalespersonLeaderboardData[]
		>((acc, guest) => {
			if (!guest.scans.length) return acc

			return guest.scans.reduce((scanAcc, scan) => {
				const {id, firstName, lastName} = scan.user
				const existingIndex = scanAcc.findIndex(sp => sp.userId === id)

				if (existingIndex >= 0) {
					scanAcc[existingIndex]?.leadsCaptured.add(guest.id)
					return scanAcc
				}

				return [
					...scanAcc,
					{
						userId: id,
						name: `${firstName} ${lastName}`,
						imageUrl: '',
						leadsCaptured: new Set([guest.id]),
						meetingsBooked: 0,
					},
				]
			}, acc)
		}, [])

		meetings.forEach(meeting => {
			const meetingUser = meeting.meetingLink.user

			const existingSalesPerson = salesPeopleData.find(
				sp => sp.userId === meetingUser.id,
			)
			if (existingSalesPerson) {
				existingSalesPerson.meetingsBooked += 1
			} else {
				salesPeopleData.push({
					userId: meetingUser.id,
					name: `${meetingUser.firstName} ${meetingUser.lastName}`,
					imageUrl: '',
					leadsCaptured: new Set(),
					meetingsBooked: 1,
				})
			}
		})

		const totalLeadsCaptured = salesPeopleData.reduce(
			(acc, curr) => (acc += curr.leadsCaptured.size),
			0,
		)

		const totalMeetingsBooked = salesPeopleData.reduce(
			(acc, curr) => (acc += curr.meetingsBooked),
			0,
		)

		const contactCustomFieldsParsed = (
			isIpagClient
				? await prisma.contactCustomField.findMany({
						where: {
							customFieldId: {
								in: [
									IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID,
									IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID,
									IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
									IPAG_DEPARTEMENT_CUSTOM_FIELD_ID,
								],
							},
							contact: {
								guests: {
									some: {
										eventId,
									},
								},
							},
						},
						select: {
							id: true,
							data: true,
							contact: {
								select: {
									id: true,
								},
							},
							customField: {
								select: {
									id: true,
									datatype: true,
									defaultData: true,
								},
							},
						},
					})
				: []
		).map(field => {
			const parsedData = parseCustomFieldData({
				datatype: field.customField.datatype,
				defaultData: {
					...((field.customField.defaultData ?? {}) as Record<string, any>),
					...((field.data ?? {}) as Record<string, any>),
				},
				id: field.customField.id,
			})
			return {
				...field,
				data: parsedData,
			}
		})

		const attendedWorkshopAndVisitSessions =
			await prisma.workshopSession.findMany({
				where: {
					workshop: {eventId},
					attendances: {some: {}},
				},
				select: {
					id: true,
					workshop: {select: {id: true, title: true, type: true}},
					host: {select: {id: true, firstName: true, lastName: true}},
					startedAt: true,
					endedAt: true,
					attendances: {select: {guestId: true}},
				},
				orderBy: {attendances: {_count: 'desc'}},
			})

		type AggregatedWorkshopVisitInfo = {
			id: string
			title: string
			uniqueAttendeeIds: string[]
			uniqueAttendeeCount: number
			totalSessionSecondsDuration: number
			sessionCount: number
			type: WorkshopType
			hosts: {
				id: string
				firstName: string
				lastName: string
			}[]
		}

		const aggregatedWorkshopVisits: AggregatedWorkshopVisitInfo[] =
			attendedWorkshopAndVisitSessions
				.reduce<AggregatedWorkshopVisitInfo[]>((acc, curr) => {
					const existing = acc.find(item => item.title === curr.workshop.title)
					if (existing) {
						existing.uniqueAttendeeIds = existing.uniqueAttendeeIds.concat(
							curr.attendances
								.map(a => a.guestId)
								.filter(id => existing.uniqueAttendeeIds.indexOf(id) === -1),
						)
						existing.uniqueAttendeeCount = existing.uniqueAttendeeIds.length
						existing.totalSessionSecondsDuration +=
							curr.endedAt && curr.startedAt
								? differenceInSeconds(curr.endedAt, curr.startedAt)
								: 0
						existing.sessionCount += 1
						if (
							curr.host &&
							existing.hosts.findIndex(user => user.id === curr.host?.id) === -1
						) {
							existing.hosts.push({
								id: curr.host.id,
								firstName: curr.host.firstName,
								lastName: curr.host.lastName,
							})
						}
					} else {
						acc.push({
							id: curr.workshop.id,
							title: curr.workshop.title,
							uniqueAttendeeIds: curr.attendances.map(a => a.guestId),
							uniqueAttendeeCount: curr.attendances.length,
							totalSessionSecondsDuration:
								curr.endedAt && curr.startedAt
									? differenceInSeconds(curr.endedAt, curr.startedAt)
									: 0,
							sessionCount: 1,
							type: curr.workshop.type,
							hosts: curr.host
								? [
										{
											id: curr.host.id,
											firstName: curr.host.firstName,
											lastName: curr.host.lastName,
										},
									]
								: [],
						})
					}
					return acc
				}, [])
				.sort((a, b) => b.uniqueAttendeeCount - a.uniqueAttendeeCount)

		const aggregatedWorkshops = aggregatedWorkshopVisits.filter(
			w => w.type === WorkshopType.WORKSHOP,
		)

		const workshopAttendancesByGuest: Record<
			string,
			{workshopTitles: string[]; workshopTitlesString: string}
		> = {}

		aggregatedWorkshops.forEach(workshop => {
			workshop.uniqueAttendeeIds.forEach(id => {
				if (!workshopAttendancesByGuest[id]) {
					workshopAttendancesByGuest[id] = {
						workshopTitles: [workshop.title],
						workshopTitlesString: workshop.title,
					}
				} else {
					workshopAttendancesByGuest[id].workshopTitles.push(workshop.title)
					workshopAttendancesByGuest[id].workshopTitlesString =
						workshopAttendancesByGuest[id].workshopTitles.sort().join(', ')
				}
			})
		})

		const totalGuestsWithWorkshop = [
			...new Set(aggregatedWorkshops.flatMap(visit => visit.uniqueAttendeeIds)),
		].length

		let fillIndex = 0
		const workshopAttendancesCombinations: {
			workshopCombo: string
			count: number
			fill: string
		}[] = Object.entries(workshopAttendancesByGuest)
			.filter(([_, {workshopTitles}]) => workshopTitles.length > 1)
			.reduce<{workshopCombo: string; count: number; fill: string}[]>(
				(acc, [_, {workshopTitlesString}]) => {
					const existing = acc.find(
						item => item.workshopCombo === workshopTitlesString,
					)
					if (existing) {
						existing.count++
					} else {
						acc.push({
							workshopCombo: workshopTitlesString,
							count: 1,
							fill:
								fillIndex % 2 === 0
									? darkenHexColor('#EA570C', fillIndex * 10)
									: lightenHexColor('#EA570C', fillIndex * 10),
						})
					}
					fillIndex++
					if (fillIndex >= 9) fillIndex = 0
					return acc
				},
				[],
			)

		const aggregatedVisits = aggregatedWorkshopVisits.filter(
			w => w.type === WorkshopType.VISIT,
		)

		const visitsChartData = aggregatedVisits
			.sort((a, b) => b.uniqueAttendeeCount - a.uniqueAttendeeCount)
			.map(visit => {
				fillIndex++
				if (fillIndex >= 9) fillIndex = 0
				return {
					title: visit.title,
					count: visit.uniqueAttendeeCount,
					linkTo: `/events/${event.id}/workshops?workshop=${visit.id}`,
					fill:
						fillIndex % 2 === 0
							? darkenHexColor('#EA570C', fillIndex * 10)
							: lightenHexColor('#EA570C', fillIndex * 10),
				}
			})

		const guestsWithVisits = [
			...new Set(aggregatedVisits.flatMap(visit => visit.uniqueAttendeeIds)),
		]

		const totalGuestsWithVisits = guestsWithVisits.length

		fillIndex = 0
		const workshopsChartData = aggregatedWorkshops.map(workshop => {
			fillIndex++
			if (fillIndex >= 9) fillIndex = 0
			return {
				title: workshop.title,
				description: `${
					workshop.hosts.length > 0
						? 'Hosted by: ' +
							workshop.hosts.map(h => `${h.firstName} ${h.lastName}`).join(', ')
						: 'No host marked'
				} - ${workshop.sessionCount} ${pluralize('session', workshop.sessionCount)}`,
				count: workshop.uniqueAttendeeCount,
				sessionsCountLabel: `${workshop.sessionCount} ${pluralize('session', workshop.sessionCount)}`,
				linkTo: `/events/${eventId}/workshops?workshop=${workshop.id}`,
				fill:
					fillIndex % 2 === 0
						? darkenHexColor('#EA570C', fillIndex * 10)
						: lightenHexColor('#EA570C', fillIndex * 10),
			}
		})

		const totalWorkshopSessions = aggregatedWorkshops.reduce(
			(acc, curr) => (acc += curr.sessionCount),
			0,
		)

		const totalVisitSessions = aggregatedVisits.reduce(
			(acc, curr) => (acc += curr.sessionCount),
			0,
		)

		const medianWorkshopSessionDuration = calculateMedianTimeSpent(
			aggregatedWorkshops.map(v => v.totalSessionSecondsDuration),
		)

		const medianVisitSessionDuration = calculateMedianTimeSpent(
			aggregatedVisits.map(v => v.totalSessionSecondsDuration),
		)

		fillIndex = 0
		const formationSouhaiteeCustomFieldsParsed =
			contactCustomFieldsParsed.filter(
				field =>
					field.customField.id === IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
			)
		const formationSouhaiteeData = formationSouhaiteeCustomFieldsParsed
			.filter(field => field.data?.value)
			.reduce(
				(acc, field) => {
					const value = field.data.value as string
					const existing = acc.find(item => item.name === value)

					if (existing) {
						existing.total++
					} else {
						acc.push({
							name: value,
							total: 1,
							fill:
								fillIndex % 2 === 0
									? darkenHexColor('#EA570C', fillIndex * 10)
									: lightenHexColor('#EA570C', fillIndex * 10),
						})
					}
					fillIndex++
					if (fillIndex >= 9) fillIndex = 0

					return acc
				},
				[] as Array<{name: string; total: number; fill: string}>,
			)
			.sort((a, b) => b.total - a.total)

		fillIndex = 0
		const niveauDetudesContactCustomFields = contactCustomFieldsParsed.filter(
			field => field.customField.id === IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_ID,
		)
		const niveauDetudesData = niveauDetudesContactCustomFields
			.filter(field => field.data?.value)
			.reduce(
				(acc, field) => {
					const value = field.data.value as string
					const existing = acc.find(item => item.name === value)

					if (existing) {
						existing.total++
					} else {
						acc.push({
							name: value,
							total: 1,
							fill:
								fillIndex % 2 === 0
									? darkenHexColor('#EA570C', fillIndex * 10)
									: lightenHexColor('#EA570C', fillIndex * 10),
						})
					}
					fillIndex++
					if (fillIndex >= 9) fillIndex = 0

					return acc
				},
				[] as Array<{name: string; total: number; fill: string}>,
			)
			.sort((a, b) => b.total - a.total)

		fillIndex = 0
		const origineTypeContactCustomFieldsParsed =
			contactCustomFieldsParsed.filter(
				field => field.customField.id === IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID,
			)
		const guestsByOrigineType = guests
			.map(g => g.contact.id)
			.map(
				contactId =>
					origineTypeContactCustomFieldsParsed.find(
						field => field.contact.id === contactId,
					) ?? null,
			)
			.reduce<{type: string; count: number; fill: string}[]>((acc, field) => {
				if (!field) {
					const value = 'No data'
					const existing = acc.find(item => item.type === value)
					if (existing) {
						existing.count++
					} else {
						acc.push({
							type: value,
							count: 1,
							fill: '#D1D5DB',
						})
					}
				} else {
					const value = field.data.value as string
					const existing = acc.find(item => item.type === value)
					if (existing) {
						existing.count++
					} else {
						acc.push({
							type: value,
							count: 1,
							fill:
								fillIndex % 2 === 0
									? darkenHexColor('#EA570C', fillIndex * 25)
									: lightenHexColor('#EA570C', fillIndex * 25),
						})
					}
					fillIndex++
					if (fillIndex >= 9) fillIndex = 0
				}
				return acc
			}, [])

		fillIndex = 0
		const departementContactCustomFieldsParsed =
			contactCustomFieldsParsed.filter(
				field => field.customField.id === IPAG_DEPARTEMENT_CUSTOM_FIELD_ID,
			)
		const guestsByDepartement = guests
			.map(g => g.contact.id)
			.map(
				contactId =>
					departementContactCustomFieldsParsed.find(
						field => field.contact.id === contactId,
					) ?? null,
			)
			.reduce<{departement: string; count: number; fill: string}[]>(
				(acc, field) => {
					if (!field) {
						const value = 'No data'
						const existing = acc.find(item => item.departement === value)
						if (existing) {
							existing.count++
						} else {
							acc.push({
								departement: value,
								count: 1,
								fill: '#D1D5DB',
							})
						}
					} else {
						const value = field.data.value as string
						const existing = acc.find(item => item.departement === value)
						if (existing) {
							existing.count++
						} else {
							acc.push({
								departement: value,
								count: 1,
								fill:
									fillIndex % 2 === 0
										? darkenHexColor('#EA570C', fillIndex * 10)
										: lightenHexColor('#EA570C', fillIndex * 10),
							})
						}
						fillIndex++
						if (fillIndex >= 9) fillIndex = 0
					}
					return acc
				},
				[],
			)

		fillIndex = 0
		const visitsByFormationSouhaitee = guestsWithVisits
			.map(g => guests.find(guest => guest.id === g)!.contact.id)
			.map(
				contactId =>
					formationSouhaiteeCustomFieldsParsed.find(
						field => field.contact.id === contactId,
					) ?? null,
			)
			.reduce<{name: string; count: number; fill: string}[]>((acc, field) => {
				if (!field) {
					const value = 'No data'
					const existing = acc.find(item => item.name === value)
					if (existing) {
						existing.count++
					} else {
						acc.push({
							name: value,
							count: 1,
							fill: '#D1D5DB',
						})
					}
				} else {
					const value = field.data.value as string
					const existing = acc.find(item => item.name === value)
					if (existing) {
						existing.count++
					} else {
						acc.push({
							name: value,
							count: 1,
							fill:
								fillIndex % 2 === 0
									? darkenHexColor('#EA570C', fillIndex * 10)
									: lightenHexColor('#EA570C', fillIndex * 10),
						})
					}
				}
				fillIndex++
				if (fillIndex >= 9) fillIndex = 0
				return acc
			}, [])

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

		const attendedAndWorkshopPercentage = Math.round(
			(totalGuestsWithWorkshop / totalGuestsAttended) * 100,
		)

		const attendedAndVisitedPercentage = Math.round(
			(totalGuestsWithVisits / totalGuestsAttended) * 100,
		)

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
			ownedEvent,
			thirdPartyEvent,
			salesPeopleData,
			totalLeadsCaptured,
			totalMeetingsBooked,
			isIpagClient,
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
			visitsChartData,
			visitsByFormationSouhaitee,
			totalVisitSessions,
			totalGuestsWithVisits,
			medianVisitSessionDuration,
			attendedAndVisitedPercentage,
			totalWorkshopSessions,
			workshopsChartData,
			workshopAttendancesCombinations,
			medianWorkshopSessionDuration,
			attendedAndWorkshopPercentage,
			totalGuestsWithWorkshop,
			guestsByOrigineType,
			guestsByDepartement,
			niveauDetudesData,
			formationSouhaiteeData,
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
				'border p-2 sm:p-6 sm:pt-4 rounded-xl bg-accent',
				className,
			)}
		>
			<div className="flex justify-between items-center mb-2">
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
						? 'grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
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
		thirdPartyEvent,
		salesPeopleData,
		totalLeadsCaptured,
		totalMeetingsBooked,
		ownedEvent,
		isIpagClient,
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
		visitsChartData,
		visitsByFormationSouhaitee,
		totalVisitSessions,
		totalGuestsWithVisits,
		medianVisitSessionDuration,
		attendedAndVisitedPercentage,
		totalWorkshopSessions,
		workshopsChartData,
		workshopAttendancesCombinations,
		medianWorkshopSessionDuration,
		attendedAndWorkshopPercentage,
		totalGuestsWithWorkshop,
		guestsByOrigineType,
		guestsByDepartement,
		niveauDetudesData,
		formationSouhaiteeData,
	} = loaderData
	const [guestTimeSpentDialogOpen, setGuestTimeSpentDialogOpen] =
		useState(false)

	return (
		<>
			<div className="flex flex-col">
				{thirdPartyEvent ? (
					<MetricsGroup
						title="General"
						icon={ChartLineData01Icon}
						containerClassName="grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
					>
						<NumericalMetricCard
							title="Total Leads Captured"
							value={totalLeadsCaptured}
							variant="compact"
							className="col-span-1"
							infoText="Number of leads scanned/added during event"
						/>
						<NumericalMetricCard
							title="Total Meetings Booked"
							value={totalMeetingsBooked}
							variant="compact"
							className="col-span-1"
							infoText="Number of meetings with leads booked during event"
						/>
						<SalesLeaderboard
							salesPeople={salesPeopleData}
							className="col-span-2 lg:col-span-3 xl:col-span-4 2xl:col-span-5"
						/>
					</MetricsGroup>
				) : null}
				{ownedEvent ? (
					<div className="flex flex-col gap-y-6">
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
									medianTimeToRsvp
										? secondsToDhm(medianTimeToRsvp, true)
										: undefined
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
						<MetricsGroup title="Visits" icon={MentoringIcon}>
							<div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:order-2">
								<NumericalMetricCard
									title="Total visits run"
									value={totalVisitSessions}
									className="col-span-1"
									infoText="Total number of visits carried out by runners"
									variant="compact"
								/>

								<NumericalMetricCard
									title="Guests that completed a visit"
									value={`${attendedAndVisitedPercentage}%`}
									secondaryValue={totalGuestsWithVisits}
									className="col-span-1"
									infoText="Percentage of checked-in + total number of guests who completed a visit"
									variant="compact"
								/>

								<NumericalMetricCard
									title="Median visit duration"
									value={secondsToDhm(medianVisitSessionDuration ?? 0, true)}
									className="col-span-1"
									infoText="Median duration of visits carried out by runners"
									variant="compact"
								/>
							</div>

							{isIpagClient ? (
								<PieChartCard
									title="Visits by Formation Souhaitées"
									data={visitsByFormationSouhaitee}
									countName="Visit"
									className="col-span-1 lg:col-span-2"
									showLegend
									legendLimit={5}
								/>
							) : null}
							<BarChartCard
								title="Best Performing Runners"
								data={visitsChartData}
								nameKey="title"
								countName="Total guests shown"
								className="lg:order-3 col-span-1 md:col-span-3 lg:col-span-4"
							/>
						</MetricsGroup>
						<MetricsGroup title="Workshops" icon={TeacherIcon}>
							<div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:order-2">
								<NumericalMetricCard
									title="Total workshops run"
									value={totalWorkshopSessions}
									className="col-span-1"
									infoText="Total number of workshops that were run"
									variant="compact"
								/>

								<NumericalMetricCard
									title="Median workshops duration"
									value={secondsToDhm(medianWorkshopSessionDuration ?? 0, true)}
									className="col-span-1"
									infoText="Median duration of workshops that were run"
									variant="compact"
								/>

								<NumericalMetricCard
									title="Guests that attended a workshop"
									value={`${attendedAndWorkshopPercentage}%`}
									secondaryValue={totalGuestsWithWorkshop}
									className="col-span-1"
									infoText="Percentage of checked-in + total number of guests who attended a workshop"
									variant="compact"
								/>
							</div>

							<PieChartCard
								title="Multiple Workshops"
								description="Guests that attended more than 1 workshop"
								data={workshopAttendancesCombinations}
								nameKey="workshopCombo"
								countName="Guest"
								className="col-span-1 lg:col-span-2"
								showLegend
								legendLimit={5}
							/>

							<BarChartCard
								title="Best Performing Workshops"
								description="Workshops ordered by total attendance"
								data={workshopsChartData}
								innerBarLabelKey="sessionsCountLabel"
								nameKey="title"
								countName="Total Attendance"
								className="lg:order-3 col-span-1 md:col-span-3 lg:col-span-4"
							/>
						</MetricsGroup>

						{isIpagClient ? (
							<MetricsGroup title="Guests" icon={UserMultiple02Icon}>
								<PieChartCard
									title="Guests by Origine Type"
									data={guestsByOrigineType}
									nameKey="type"
									countName="Guest"
									className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2"
									showLegend
									legendLimit={5}
								/>
								<PieChartCard
									title="Guests by Département"
									data={guestsByDepartement}
									nameKey="departement"
									countName="Guest"
									className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2"
									showLegend
									legendLimit={5}
								/>

								<BarChartCard
									title="Formation Souhaitées"
									data={formationSouhaiteeData}
									countKey="total"
									countName="Total"
									className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4"
								/>

								<BarChartCard
									title="Niveau d'étude"
									data={niveauDetudesData}
									countKey="total"
									countName="Total"
									className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4"
								/>
							</MetricsGroup>
						) : null}
					</div>
				) : null}
			</div>
		</>
	)
}
