import {invariantResponse} from '@epic-web/invariant'
import {
	ChartLineData01Icon,
	type HugeiconsProps,
	MentoringIcon,
	TeacherIcon,
	UserMultiple02Icon,
} from '@hugeicons/react'
import {ReviewStatus, Rsvp, WorkshopType} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {differenceInSeconds} from 'date-fns'
import React, {type ReactNode, useState} from 'react'
import {
	Bar,
	BarChart,
	Customized,
	Label,
	Pie,
	PieChart,
	ResponsiveContainer,
	Text,
	XAxis,
	YAxis,
} from 'recharts'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {H1} from '~/components/h1'
import NumericalMetricCard from '~/components/numerical_metric_card'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from '~/components/ui/chart'
import {Link} from '~/components/ui/link'
import SearchableListDialog from '~/components/ui/searchable_list_dialog'
import {requireUser} from '~/utils/auth.server'
import {IPAG_BUSINESS_SCHOOL_CLIENT_SLUG} from '~/utils/client.server'
import {darkenHexColor, lightenHexColor} from '~/utils/colors'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {
	IPAG_DEPARTEMENT_CUSTOM_FIELD_ID,
	IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
	IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_IDS,
	IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID,
} from '~/utils/custom_field/custom_field.server'
import {prisma} from '~/utils/db.server'
import {calculateMedianTimeSpentAtEvent} from '~/utils/event.server'
import {calculateMedianTimeSpent, cn, secondsToDhm} from '~/utils/misc'
import {handleNaN} from '~/utils/numbers.server'

export const handle = {
	breadcrumb: 'analytics',
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title + ' Analytics' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title + ' Analytics' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/analytics`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, ...(user.admin ? {} : {clientId: client.id})},
		select: {
			id: true,
			title: true,
			clientId: true,
			campaignSentAt: true,
			endDate: true,
			cancelledAt: true,
			waitlistEnabledAt: true,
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

	const attendedWorkshopVisitSessions = await prisma.workshopSession.findMany({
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
		attendedWorkshopVisitSessions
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
	const visitsData = aggregatedVisits
		.sort((a, b) => b.uniqueAttendeeCount - a.uniqueAttendeeCount)
		.map(visit => {
			fillIndex++
			if (fillIndex >= 9) fillIndex = 0
			return {
				...visit,
				chartData: {
					title: visit.title,
					attendanceCount: visit.uniqueAttendeeCount,
					fill:
						fillIndex % 2 === 0
							? darkenHexColor('#EA570C', fillIndex * 10)
							: lightenHexColor('#EA570C', fillIndex * 10),
				},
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
			...workshop,
			chartData: {
				title: workshop.title,
				attendanceCount: workshop.uniqueAttendeeCount,
				fill:
					fillIndex % 2 === 0
						? darkenHexColor('#EA570C', fillIndex * 10)
						: lightenHexColor('#EA570C', fillIndex * 10),
			},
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

	const isIpagClient = client.slug === IPAG_BUSINESS_SCHOOL_CLIENT_SLUG

	const formationSouhaiteeContactCustomFields = isIpagClient
		? await prisma.contactCustomField.findMany({
				where: {
					customFieldId: IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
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
	const formaionSouhaiteeCustomFieldsParsed =
		formationSouhaiteeContactCustomFields.map(field => {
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

	fillIndex = 0
	const formationSouhaiteeData = formaionSouhaiteeCustomFieldsParsed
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
	const top3FormationSouhaitee = formationSouhaiteeData.slice(0, 3)

	const niveauDetudesContactCustomFields = isIpagClient
		? await prisma.contactCustomField.findMany({
				where: {
					customFieldId: {
						in: IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_IDS,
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

	fillIndex = 0
	const niveauDetudesData = niveauDetudesContactCustomFields
		.map(field => {
			const parsedData = parseCustomFieldData({
				id: field.id,
				datatype: field.customField.datatype,
				defaultData: {
					...((field.customField.defaultData ?? {}) as Record<string, any>),
					...((field.data ?? {}) as Record<string, any>),
				},
			})
			return {
				...field,
				data: parsedData,
			}
		})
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
	const top3NiveauDetudes = niveauDetudesData.slice(0, 3)

	const guests = (
		await prisma.guest.findMany({
			where: {eventId: eventId},
			select: {
				id: true,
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

	const origineTypeContactCustomFieldsParsed = (
		isIpagClient
			? await prisma.contactCustomField.findMany({
					where: {
						customFieldId: IPAG_ORIGINE_TYPE_CUSTOM_FIELD_ID,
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

	fillIndex = 0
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
							fillIndex === 0 || fillIndex % 2 === 0
								? darkenHexColor('#EA570C', fillIndex * 25)
								: lightenHexColor('#EA570C', fillIndex * 25),
					})
				}
				fillIndex++
				if (fillIndex >= 9) fillIndex = 0
			}
			return acc
		}, [])

	const departementContactCustomFieldsParsed = (
		isIpagClient
			? await prisma.contactCustomField.findMany({
					where: {
						customFieldId: IPAG_DEPARTEMENT_CUSTOM_FIELD_ID,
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

	fillIndex = 0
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
								fillIndex === 0 || fillIndex % 2 === 0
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
				formaionSouhaiteeCustomFieldsParsed.find(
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

	const rsvpYesAttended = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length > 0,
	).length

	const noShowNumber = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length === 0,
	).length
	const noShowRate = Math.round(handleNaN(noShowNumber / rsvpedYesCount) * 100)

	return {
		guests,
		event,
		client,
		ipagClientId: IPAG_BUSINESS_SCHOOL_CLIENT_SLUG,
		medianTimeToRsvp,
		workshopAttendancesCombinations,
		noShowNumber,
		noShowRate,
		visitsData,
		totalWalkIns,
		rsvpedYesCount,
		totalGuestsAttended,
		attendedAndVisitedPercentage,
		guestsByOrigineType,
		guestsByDepartement,
		totalGuestsWithWorkshop,
		attendedAndWorkshopPercentage,
		visitsByFormationSouhaitee,
		rsvpYesAttended,
		medianTimeSpentAtEvent,
		totalGuestsWithVisits,
		aggregatedWorkshops,
		workshopsChartData,
		isIpagClient,
		totalWorkshopSessions,
		medianWorkshopSessionDuration,
		aggregatedVisits,
		totalVisitSessions,
		medianVisitSessionDuration,
		formationSouhaiteeData,
		niveauDetudesData,
		top3FormationSouhaitee,
		top3NiveauDetudes,
	}
}

function MetricsGroup({
	title,
	icon,
	children,
	className,
	gridClassName,
	grid = true,
}: {
	title: string
	icon?: React.FC<
		Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
	>
	children: ReactNode
	className?: string
	gridClassName?: string
	grid?: boolean
}) {
	return (
		<div className={cn('border p-6 pt-4 rounded-xl bg-accent', className)}>
			<div className="flex justify-between items-center mb-2">
				<h3>{title}</h3>
				{icon
					? React.createElement(icon, {
							className: 'size-6',
						})
					: null}
			</div>
			<div
				className={cn(
					grid
						? 'grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
						: 'flex flex-col',
					'gap-4',
					gridClassName,
				)}
			>
				{children}
			</div>
		</div>
	)
}

export default function Analytics() {
	const {
		guests,
		client,
		ipagClientId,
		event,
		medianTimeToRsvp,
		totalGuestsWithWorkshop,
		attendedAndWorkshopPercentage,
		noShowNumber,
		visitsData,
		totalWalkIns,
		noShowRate,
		rsvpedYesCount,
		totalGuestsAttended,
		workshopAttendancesCombinations,
		visitsByFormationSouhaitee,
		isIpagClient,
		guestsByDepartement,
		medianTimeSpentAtEvent,
		attendedAndVisitedPercentage,
		guestsByOrigineType,
		totalGuestsWithVisits,
		workshopsChartData,
		totalWorkshopSessions,
		medianWorkshopSessionDuration,
		totalVisitSessions,
		medianVisitSessionDuration,
		formationSouhaiteeData,
		niveauDetudesData,
		top3FormationSouhaitee,
		top3NiveauDetudes,
	} = useLoaderData<typeof loader>()
	const [guestTimeSpentDialogOpen, setGuestTimeSpentDialogOpen] =
		useState(false)

	return (
		<>
			<div className="flex flex-col gap-y-4">
				<H1>Event Analytics</H1>
				<div className="flex flex-col gap-y-6">
					<MetricsGroup title="General" icon={ChartLineData01Icon}>
						<NumericalMetricCard
							title="Total RSVP'd Going"
							value={rsvpedYesCount}
							className="col-span-1"
							infoText="Number of guests who RSVPd as Going"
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
						/>

						<NumericalMetricCard
							title="Total Checked In"
							value={totalGuestsAttended}
							className="col-span-1"
							infoText="Total number of guests + walk-ins that were checked in to the event"
						/>

						<NumericalMetricCard
							title="Total Walk-Ins"
							value={totalWalkIns}
							className="col-span-1"
							infoText="Total number of walk-in guests that were not previously on the guestlist / had not RSVPd"
						/>

						<NumericalMetricCard
							title="No Shows"
							value={`${noShowRate}%`}
							secondaryValue={noShowNumber}
							className="col-span-1"
							infoText="Percentage + total number of guests who RSVPd as Going but did not check in to the event"
						/>

						<SearchableListDialog
							title="Time spent by Guest"
							description={`Median - ${secondsToDhm(medianTimeSpentAtEvent)}`}
							open={guestTimeSpentDialogOpen}
							setOpen={setGuestTimeSpentDialogOpen}
							options={guests
								.sort((a, b) => b.timeSpentAtEvent - a.timeSpentAtEvent)
								.map(g => ({
									value: `${g.contact.firstName} ${g.contact.lastName}`,
									badge: {
										label: secondsToDhm(g.timeSpentAtEvent),
										className:
											g.timeSpentAtEvent > medianTimeSpentAtEvent + 3600
												? 'bg-green-200 text-green-800'
												: g.timeSpentAtEvent <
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
							value={secondsToDhm(medianTimeSpentAtEvent, true)}
							className="col-span-1"
							onViewMore={() => setGuestTimeSpentDialogOpen(true)}
							viewMoreText="View by Guest"
							infoText="Median time spent by guests at the event"
						/>
					</MetricsGroup>
					<MetricsGroup title="Visits" icon={MentoringIcon}>
						<NumericalMetricCard
							title="Total visit sessions"
							value={totalVisitSessions}
							className="col-span-1"
							infoText="Total number of visits carried out by runners"
						/>

						<NumericalMetricCard
							title="Guests that completed a visit"
							value={`${attendedAndVisitedPercentage}%`}
							secondaryValue={totalGuestsWithVisits}
							className="col-span-1"
							infoText="Percentage of checked-in + total number of guests who completed a visit"
						/>

						<NumericalMetricCard
							title="Median visit duration"
							value={secondsToDhm(medianVisitSessionDuration, true)}
							className="col-span-1"
							infoText="Median duration of visits carried out by runners"
						/>

						{isIpagClient ? (
							<Card className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 flex flex-col bg-background rounded-md">
								<CardHeader>
									<CardTitle>Visits by Formation Souhaitées</CardTitle>
								</CardHeader>
								<CardContent className="grow pb-0">
									<ResponsiveContainer width="100%">
										<ChartContainer
											config={visitsByFormationSouhaitee.reduce<
												Record<string, {label: string}>
											>((acc, curr) => {
												acc[curr.name] = {
													label: curr.name,
												}
												return acc
											}, {})}
											className="mx-auto aspect-square min-h-[250px] [&_.recharts-pie-label-text]:fill-foreground [&_.recharts-pie-label-line]:stroke-[2px]"
										>
											<PieChart>
												<ChartTooltip
													cursor={false}
													content={<ChartTooltipContent hideLabel />}
												/>
												<Pie
													data={visitsByFormationSouhaitee}
													dataKey="count"
													nameKey="name"
													label
													innerRadius="50%"
													strokeWidth={5}
												>
													<Label
														content={({viewBox}) => {
															if (
																viewBox &&
																'cx' in viewBox &&
																'cy' in viewBox
															) {
																return (
																	<text
																		x={viewBox.cx}
																		y={viewBox.cy}
																		textAnchor="middle"
																		dominantBaseline="middle"
																	>
																		<tspan
																			x={viewBox.cx}
																			y={viewBox.cy}
																			className="fill-foreground text-3xl font-bold"
																		>
																			{visitsByFormationSouhaitee.reduce(
																				(acc, curr) => acc + curr.count,
																				0,
																			)}
																		</tspan>
																		<tspan
																			x={viewBox.cx}
																			y={(viewBox.cy || 0) + 24}
																			className="fill-muted-foreground"
																		>
																			Visits
																		</tspan>
																	</text>
																)
															}
														}}
													/>
												</Pie>
												<Customized
													component={() => {
														return visitsByFormationSouhaitee.length === 0 ? (
															<Text
																style={{transform: `translate(50%, 50%)`}}
																x={0}
																textAnchor="middle"
																verticalAnchor="middle"
																fontSize={14}
															>
																No data available
															</Text>
														) : null
													}}
												/>
											</PieChart>
										</ChartContainer>
									</ResponsiveContainer>
								</CardContent>
							</Card>
						) : null}
						<Card className="lg:order-3 md:col-span-2 lg:col-span-3 xl:col-span-4 flex flex-col bg-background rounded-md">
							<CardHeader>
								<CardTitle>Best Performing Runners</CardTitle>
							</CardHeader>
							<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
								{visitsData.length > 0 ? (
									<>
										<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
											{visitsData.slice(0, 3).map((visit, index) => (
												<div
													key={visit.id}
													className="relative group flex items-center font-body bg-accent border !text-foreground hover:bg-secondary-100 rounded-md p-2"
												>
													<Link
														to={`/events/${event.id}/workshops?workshop=${visit.id}`}
														className="absolute w-full h-full top-0 left-0"
													>
														<span className="sr-only">See workshop page</span>
													</Link>
													<div className="flex w-full items-center justify-between gap-x-2">
														<div>
															<span className="text-sm font-medium leading-none">
																{visit.title}
															</span>
														</div>
														<span>
															{index === 0
																? '🥇'
																: index === 1
																	? '🥈'
																	: index === 2
																		? '🥉'
																		: null}
														</span>
													</div>
												</div>
											))}
										</div>
										<ResponsiveContainer
											width="100%"
											className="min-h-[300px] col-span-1 lg:col-span-2"
										>
											<ChartContainer
												config={{
													attendanceCount: {
														label: 'Total Guests Shown',
														color: 'hsl(var(--secondary-100))',
													},
												}}
											>
												<BarChart data={visitsData.map(v => v.chartData)}>
													<XAxis
														dataKey="title"
														stroke="#292929"
														fontSize={12}
														tickLine={false}
														axisLine={false}
														className="!font-heading"
													/>
													<YAxis
														stroke="#292929"
														fontSize={12}
														tickLine={false}
														axisLine={false}
														interval="preserveStartEnd"
														allowDecimals={false}
														domain={
															visitsData.length === 0
																? undefined
																: [
																		0,
																		visitsData
																			.map(workshop => workshop.chartData)
																			.reduce(
																				(max, item) =>
																					Math.max(
																						max,
																						item.attendanceCount || 0,
																					),
																				0,
																			),
																	]
														}
													/>
													<ChartTooltip content={<ChartTooltipContent />} />
													<Bar
														dataKey="attendanceCount"
														radius={[4, 4, 0, 0]}
													/>
													<Customized
														component={() => {
															return visitsData.length === 0 ? (
																<Text
																	style={{transform: `translate(50%, 50%)`}}
																	x={0}
																	textAnchor="middle"
																	verticalAnchor="middle"
																	fontSize={14}
																>
																	No data available
																</Text>
															) : null
														}}
													/>
												</BarChart>
											</ChartContainer>
										</ResponsiveContainer>
									</>
								) : (
									<div className="flex items-center justify-center w-full h-full col-span-3 min-h-[300px]">
										<p className="text-muted-foreground">No data available</p>
									</div>
								)}
							</CardContent>
						</Card>
					</MetricsGroup>
					<MetricsGroup title="Workshops" icon={TeacherIcon}>
						<div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:order-2">
							<NumericalMetricCard
								title="Total workshops run"
								value={totalWorkshopSessions}
								className="col-span-1"
								infoText="Total number of workshops that were run"
							/>

							<NumericalMetricCard
								title="Median workshops duration"
								value={secondsToDhm(medianWorkshopSessionDuration, true)}
								className="col-span-1"
								infoText="Median duration of workshops that were run"
							/>

							<NumericalMetricCard
								title="Guests that attended a workshop"
								value={`${attendedAndWorkshopPercentage}%`}
								secondaryValue={totalGuestsWithWorkshop}
								className="col-span-1"
							/>
						</div>

						<Card className="col-span-1 lg:col-span-2 flex flex-col bg-background rounded-md">
							<CardHeader>
								<CardTitle>Multiple Workshops</CardTitle>
								<CardDescription>
									Guests that attended more than 1 workshop
								</CardDescription>
							</CardHeader>
							<CardContent className="grow pb-0">
								<ResponsiveContainer width="100%">
									<ChartContainer
										config={workshopAttendancesCombinations.reduce<
											Record<string, {label: string}>
										>((acc, curr) => {
											acc[curr.workshopCombo] = {
												label: curr.workshopCombo.split(',').join('  &  '),
											}
											return acc
										}, {})}
										className="mx-auto aspect-square min-h-[250px] [&_.recharts-pie-label-text]:fill-foreground [&_.recharts-pie-label-line]:stroke-[2px]"
									>
										<PieChart>
											<ChartTooltip
												cursor={false}
												content={<ChartTooltipContent hideLabel />}
											/>
											<Pie
												data={workshopAttendancesCombinations}
												dataKey="count"
												nameKey="workshopCombo"
												label
												innerRadius="50%"
												strokeWidth={5}
											>
												<Label
													content={({viewBox}) => {
														if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
															return (
																<text
																	x={viewBox.cx}
																	y={viewBox.cy}
																	textAnchor="middle"
																	dominantBaseline="middle"
																>
																	<tspan
																		x={viewBox.cx}
																		y={viewBox.cy}
																		className="fill-foreground text-3xl font-bold"
																	>
																		{workshopAttendancesCombinations.reduce(
																			(acc, curr) => acc + curr.count,
																			0,
																		)}
																	</tspan>
																	<tspan
																		x={viewBox.cx}
																		y={(viewBox.cy || 0) + 24}
																		className="fill-muted-foreground"
																	>
																		Guests
																	</tspan>
																</text>
															)
														}
													}}
												/>
											</Pie>
											<Customized
												component={() => {
													return workshopAttendancesCombinations.length ===
														0 ? (
														<Text
															style={{transform: `translate(50%, 50%)`}}
															x={0}
															textAnchor="middle"
															verticalAnchor="middle"
															fontSize={14}
														>
															No data available
														</Text>
													) : null
												}}
											/>
										</PieChart>
									</ChartContainer>
								</ResponsiveContainer>
							</CardContent>
						</Card>

						<Card className="lg:order-3 col-span-1 md:col-span-3 lg:col-span-4 flex flex-col bg-background rounded-md">
							<CardHeader>
								<CardTitle>Best Performing Workshops</CardTitle>
							</CardHeader>
							<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
								{workshopsChartData.length > 0 ? (
									<>
										<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
											{workshopsChartData.slice(0, 3).map((workshop, index) => (
												<div
													key={workshop.id}
													className="relative group flex items-center font-body bg-accent border !text-foreground hover:bg-secondary-100 rounded-md p-2"
												>
													<Link
														to={`/events/${event.id}/workshops?workshop=${workshop.id}`}
														className="absolute w-full h-full top-0 left-0"
													>
														<span className="sr-only">See workshop page</span>
													</Link>
													<div className="flex w-full items-center justify-between gap-x-2">
														<div>
															<span className="text-sm font-medium leading-none">
																{workshop.title}
															</span>

															<p className="text-xs text-muted-foreground font-normal font-body !normal-case">
																{workshop.hosts.length > 0
																	? `Hosted by ${workshop.hosts.map(host => `${host.firstName} ${host.lastName}`).join(', ')}`
																	: 'No host'}
															</p>
														</div>
														<span>
															{index === 0
																? '🥇'
																: index === 1
																	? '🥈'
																	: index === 2
																		? '🥉'
																		: null}
														</span>
													</div>
												</div>
											))}
										</div>
										<ResponsiveContainer
											width="100%"
											className="min-h-[300px] col-span-1 lg:col-span-2"
										>
											<ChartContainer
												config={{
													attendanceCount: {
														label: 'Total Attendance',
														color: 'hsl(var(--secondary-100))',
													},
												}}
											>
												<BarChart
													data={workshopsChartData.map(
														workshop => workshop.chartData,
													)}
												>
													<XAxis
														dataKey="title"
														stroke="#292929"
														fontSize={12}
														tickLine={false}
														axisLine={false}
														className="!font-heading"
													/>
													<YAxis
														stroke="#292929"
														fontSize={12}
														tickLine={false}
														axisLine={false}
														interval="preserveStartEnd"
														allowDecimals={false}
														domain={
															workshopsChartData.length === 0
																? undefined
																: [
																		0,
																		workshopsChartData
																			.map(workshop => workshop.chartData)
																			.reduce(
																				(max, item) =>
																					Math.max(
																						max,
																						item.attendanceCount || 0,
																					),
																				0,
																			),
																	]
														}
													/>
													<ChartTooltip content={<ChartTooltipContent />} />
													<Bar
														dataKey="attendanceCount"
														radius={[4, 4, 0, 0]}
													/>
													<Customized
														component={() => {
															return workshopsChartData.length === 0 ? (
																<Text
																	style={{transform: `translate(50%, 50%)`}}
																	x={0}
																	textAnchor="middle"
																	verticalAnchor="middle"
																	fontSize={14}
																>
																	No data available
																</Text>
															) : null
														}}
													/>
												</BarChart>
											</ChartContainer>
										</ResponsiveContainer>
									</>
								) : (
									<div className="flex items-center justify-center w-full h-full col-span-3 min-h-[300px]">
										<p className="text-muted-foreground">No data available</p>
									</div>
								)}
							</CardContent>
						</Card>
					</MetricsGroup>

					<MetricsGroup title="Guests" icon={UserMultiple02Icon} grid={false}>
						{client.slug === ipagClientId ? (
							<>
								<Card className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 flex flex-col bg-background rounded-md">
									<CardHeader>
										<CardTitle>Guests by Origine Type</CardTitle>
									</CardHeader>
									<CardContent className="grow pb-0">
										<ResponsiveContainer width="100%">
											<ChartContainer
												config={guestsByOrigineType.reduce<
													Record<string, {label: string}>
												>((acc, curr) => {
													acc[curr.type] = {
														label: curr.type,
													}
													return acc
												}, {})}
												className="mx-auto aspect-square min-h-[250px] [&_.recharts-pie-label-text]:fill-foreground [&_.recharts-pie-label-line]:stroke-[2px]"
											>
												<PieChart>
													<ChartTooltip
														cursor={false}
														content={<ChartTooltipContent hideLabel />}
													/>
													<Pie
														data={guestsByOrigineType}
														dataKey="count"
														nameKey="type"
														label
														innerRadius="50%"
														strokeWidth={5}
													>
														<Label
															content={({viewBox}) => {
																if (
																	viewBox &&
																	'cx' in viewBox &&
																	'cy' in viewBox
																) {
																	return (
																		<text
																			x={viewBox.cx}
																			y={viewBox.cy}
																			textAnchor="middle"
																			dominantBaseline="middle"
																		>
																			<tspan
																				x={viewBox.cx}
																				y={viewBox.cy}
																				className="fill-foreground text-3xl font-bold"
																			>
																				{guestsByOrigineType.reduce(
																					(acc, curr) => acc + curr.count,
																					0,
																				)}
																			</tspan>
																			<tspan
																				x={viewBox.cx}
																				y={(viewBox.cy || 0) + 24}
																				className="fill-muted-foreground"
																			>
																				Guests
																			</tspan>
																		</text>
																	)
																}
															}}
														/>
													</Pie>
													<Customized
														component={() => {
															return guestsByOrigineType.length === 0 ? (
																<Text
																	style={{transform: `translate(50%, 50%)`}}
																	x={0}
																	textAnchor="middle"
																	verticalAnchor="middle"
																	fontSize={14}
																>
																	No data available
																</Text>
															) : null
														}}
													/>
												</PieChart>
											</ChartContainer>
										</ResponsiveContainer>
									</CardContent>
								</Card>
								<Card className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 flex flex-col bg-background rounded-md">
									<CardHeader>
										<CardTitle>Guests by Département</CardTitle>
									</CardHeader>
									<CardContent className="grow pb-0">
										<ResponsiveContainer width="100%">
											<ChartContainer
												config={guestsByDepartement.reduce<
													Record<string, {label: string}>
												>((acc, curr) => {
													acc[curr.departement] = {
														label: curr.departement,
													}
													return acc
												}, {})}
												className="mx-auto aspect-square min-h-[250px] [&_.recharts-pie-label-text]:fill-foreground [&_.recharts-pie-label-line]:stroke-[2px]"
											>
												<PieChart>
													<ChartTooltip
														cursor={false}
														content={<ChartTooltipContent hideLabel />}
													/>
													<Pie
														data={guestsByDepartement}
														dataKey="count"
														nameKey="departement"
														label
														innerRadius="50%"
														strokeWidth={5}
													>
														<Label
															content={({viewBox}) => {
																if (
																	viewBox &&
																	'cx' in viewBox &&
																	'cy' in viewBox
																) {
																	return (
																		<text
																			x={viewBox.cx}
																			y={viewBox.cy}
																			textAnchor="middle"
																			dominantBaseline="middle"
																		>
																			<tspan
																				x={viewBox.cx}
																				y={viewBox.cy}
																				className="fill-foreground text-3xl font-bold"
																			>
																				{guestsByDepartement.reduce(
																					(acc, curr) => acc + curr.count,
																					0,
																				)}
																			</tspan>
																			<tspan
																				x={viewBox.cx}
																				y={(viewBox.cy || 0) + 24}
																				className="fill-muted-foreground"
																			>
																				Guests
																			</tspan>
																		</text>
																	)
																}
															}}
														/>
													</Pie>
													<Customized
														component={() => {
															return guestsByDepartement.length === 0 ? (
																<Text
																	style={{transform: `translate(50%, 50%)`}}
																	x={0}
																	textAnchor="middle"
																	verticalAnchor="middle"
																	fontSize={14}
																>
																	No data available
																</Text>
															) : null
														}}
													/>
												</PieChart>
											</ChartContainer>
										</ResponsiveContainer>
									</CardContent>
								</Card>
								<Card className="w-full flex flex-col bg-background rounded-md">
									<CardHeader>
										<CardTitle>Formation Souhaitées</CardTitle>
									</CardHeader>
									<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
										{top3FormationSouhaitee.length > 0 ? (
											<>
												<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
													{top3FormationSouhaitee.map((formation, index) => (
														<div
															key={formation.name}
															className="relative group flex items-center font-body bg-accent border !text-foreground hover:bg-secondary-100 rounded-md p-2"
														>
															<div className="flex w-full items-center justify-between gap-x-2">
																<div>
																	<span className="text-sm font-medium leading-none">
																		{formation.name}
																	</span>
																</div>
																<span>
																	{index === 0
																		? '🥇'
																		: index === 1
																			? '🥈'
																			: index === 2
																				? '🥉'
																				: null}
																</span>
															</div>
														</div>
													))}
												</div>
												<ResponsiveContainer
													width="100%"
													className="min-h-[300px] col-span-1 lg:col-span-2"
												>
													<ChartContainer
														config={{
															total: {
																label: 'Total',
																color: 'hsl(var(--secondary-100))',
															},
														}}
													>
														<BarChart data={formationSouhaiteeData}>
															<XAxis
																dataKey="name"
																stroke="#292929"
																fontSize={12}
																tickLine={false}
																axisLine={false}
																className="!font-heading"
															/>
															<YAxis
																stroke="#292929"
																fontSize={12}
																tickLine={false}
																axisLine={false}
																interval="preserveStartEnd"
																allowDecimals={false}
																domain={
																	formationSouhaiteeData.length === 0
																		? undefined
																		: [
																				0,
																				formationSouhaiteeData.reduce(
																					(max, item) =>
																						Math.max(max, item.total || 0),
																					0,
																				),
																			]
																}
															/>
															<ChartTooltip content={<ChartTooltipContent />} />
															<Bar dataKey="total" radius={[4, 4, 0, 0]} />
															<Customized
																component={() => {
																	return formationSouhaiteeData.length === 0 ? (
																		<Text
																			style={{
																				transform: `translate(50%, 50%)`,
																			}}
																			x={0}
																			textAnchor="middle"
																			verticalAnchor="middle"
																			fontSize={14}
																		>
																			No data available
																		</Text>
																	) : null
																}}
															/>
														</BarChart>
													</ChartContainer>
												</ResponsiveContainer>
											</>
										) : (
											<div className="flex items-center justify-center w-full h-full col-span-3 min-h-[300px]">
												<p className="text-muted-foreground">
													No data available
												</p>
											</div>
										)}
									</CardContent>
								</Card>
								<Card className="w-full flex flex-col bg-background rounded-md">
									<CardHeader>
										<CardTitle>Niveau d'étude</CardTitle>
									</CardHeader>
									<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
										{top3NiveauDetudes.length > 0 ? (
											<>
												<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
													{top3NiveauDetudes.map((formation, index) => (
														<div
															key={formation.name}
															className="relative group flex items-center font-body bg-accent border !text-foreground hover:bg-secondary-100 rounded-md p-2"
														>
															<div className="flex w-full items-center justify-between gap-x-2">
																<div>
																	<span className="text-sm font-medium leading-none">
																		{formation.name}
																	</span>
																</div>
																<span>
																	{index === 0
																		? '🥇'
																		: index === 1
																			? '🥈'
																			: index === 2
																				? '🥉'
																				: null}
																</span>
															</div>
														</div>
													))}
												</div>
												<ResponsiveContainer
													width="100%"
													className="min-h-[300px] col-span-1 lg:col-span-2"
												>
													<ChartContainer
														config={{
															total: {
																label: 'Total',
																color: 'hsl(var(--secondary-100))',
															},
														}}
													>
														<BarChart data={niveauDetudesData}>
															<XAxis
																dataKey="name"
																stroke="#292929"
																fontSize={12}
																tickLine={false}
																axisLine={false}
																className="!font-heading"
															/>
															<YAxis
																stroke="#292929"
																fontSize={12}
																tickLine={false}
																axisLine={false}
																interval="preserveStartEnd"
																allowDecimals={false}
																domain={
																	niveauDetudesData.length === 0
																		? undefined
																		: [
																				0,
																				niveauDetudesData.reduce(
																					(max, item) =>
																						Math.max(max, item.total || 0),
																					0,
																				),
																			]
																}
															/>
															<ChartTooltip content={<ChartTooltipContent />} />
															<Bar dataKey="total" radius={[4, 4, 0, 0]} />
															<Customized
																component={() => {
																	return niveauDetudesData.length === 0 ? (
																		<Text
																			style={{
																				transform: `translate(50%, 50%)`,
																			}}
																			x={0}
																			textAnchor="middle"
																			verticalAnchor="middle"
																			fontSize={14}
																		>
																			No data available
																		</Text>
																	) : null
																}}
															/>
														</BarChart>
													</ChartContainer>
												</ResponsiveContainer>
											</>
										) : (
											<div className="flex items-center justify-center w-full h-full col-span-3 min-h-[300px]">
												<p className="text-muted-foreground">
													No data available
												</p>
											</div>
										)}
									</CardContent>
								</Card>
							</>
						) : null}
					</MetricsGroup>
				</div>
			</div>

			<EventFloatingMenu
				eventId={event.id}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
				waitlistEnabled={!!event.waitlistEnabledAt}
			/>
		</>
	)
}
