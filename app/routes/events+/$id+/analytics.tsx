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
import BarChartCard from '~/components/bar_chart_card'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {H1} from '~/components/h1'
import NumericalMetricCard from '~/components/numerical_metric_card'
import PieChartCard from '~/components/pie_chart_card'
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
			description:
				workshop.hosts.length > 0
					? 'Hosted by: ' +
						workshop.hosts.map(h => `${h.firstName} ${h.lastName}`).join(', ')
					: undefined,
			count: workshop.uniqueAttendeeCount,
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
		visitsChartData,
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
		visitsChartData,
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
							title="No Shows"
							value={`${noShowRate}%`}
							secondaryValue={noShowNumber}
							className="col-span-1"
							infoText="Percentage + total number of guests who RSVPd as Going but did not check in to the event"
						/>

						<NumericalMetricCard
							title="Total Walk-Ins"
							value={totalWalkIns}
							className="col-span-1"
							infoText="Total number of walk-in guests that were not previously on the guestlist / had not RSVPd"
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
						<div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:order-2">
							<NumericalMetricCard
								title="Total visits run"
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
						</div>

						{isIpagClient ? (
							<PieChartCard
								title="Visits by Formation Souhaitées"
								data={visitsByFormationSouhaitee}
								countName="Visit"
								className="col-span-1 lg:col-span-2"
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
								infoText="Percentage of checked-in + total number of guests who attended a workshop"
							/>
						</div>

						<PieChartCard
							title="Multiple Workshops"
							description="Guests that attended more than 1 workshop"
							data={workshopAttendancesCombinations}
							nameKey="workshopCombo"
							countName="Guest"
							className="col-span-1 lg:col-span-2"
						/>

						<BarChartCard
							title="Best Performing Workshops"
							data={workshopsChartData}
							nameKey="title"
							countName="Total Attendance"
							className="lg:order-3 col-span-1 md:col-span-3 lg:col-span-4"
						/>
					</MetricsGroup>

					{client.slug === ipagClientId ? (
						<MetricsGroup title="Guests" icon={UserMultiple02Icon}>
							<PieChartCard
								title="Guests by Origine Type"
								data={guestsByOrigineType}
								nameKey="type"
								countName="Guest"
								className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2"
							/>
							<PieChartCard
								title="Guests by Département"
								data={guestsByDepartement}
								nameKey="departement"
								countName="Guest"
								className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-2"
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
