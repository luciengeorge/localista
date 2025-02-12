import {invariantResponse} from '@epic-web/invariant'
import {ChartLineData01Icon, MentoringIcon, TeacherIcon} from '@hugeicons/react'
import {ReviewStatus, Rsvp, WorkshopType} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {differenceInSeconds} from 'date-fns'
import {UsersIcon} from 'lucide-react'
import {useState} from 'react'
import {
	Bar,
	BarChart,
	Customized,
	ResponsiveContainer,
	Text,
	XAxis,
	YAxis,
} from 'recharts'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {H1} from '~/components/h1'
import NumericalMetricCard from '~/components/numerical_metric_card'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from '~/components/ui/chart'
import {Link} from '~/components/ui/link'
import SearchableListDialog from '~/components/ui/searchable_list_dialog'
import {requireUser} from '~/utils/auth.server'
import {IPAG_BUSINESS_SCHOOL_CLIENT_SLUG} from '~/utils/client.server'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {
	IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
	IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_IDS,
} from '~/utils/custom_field/custom_field.server'
import {prisma} from '~/utils/db.server'
import {calculateMedianTimeSpentSeconds} from '~/utils/event.server'
import {secondsToDhm} from '~/utils/misc'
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
	const aggregatedVisits = aggregatedWorkshopVisits.filter(
		w => w.type === WorkshopType.VISIT,
	)
	const totalGuestsWithVisits = [
		...new Set(aggregatedVisits.flatMap(visit => visit.uniqueAttendeeIds)),
	].length

	const top3Workshops = aggregatedWorkshops.slice(0, 3).map(workshop => ({
		...workshop,
		chartData: {
			title: workshop.title,
			attendanceCount: workshop.uniqueAttendeeCount,
			fill: '#EA570C',
		},
	}))

	const totalWorkshopSessions = aggregatedWorkshops.reduce(
		(acc, curr) => (acc += curr.sessionCount),
		0,
	)
	const totalWorkshopSessionsSecondsDuration = aggregatedWorkshops.reduce(
		(acc, curr) => acc + curr.totalSessionSecondsDuration,
		0,
	)
	const totalVisitSessions = aggregatedVisits.reduce(
		(acc, curr) => (acc += curr.sessionCount),
		0,
	)
	const totalVisitSessionsSecondsDuration = aggregatedVisits.reduce(
		(acc, curr) => acc + curr.totalSessionSecondsDuration,
		0,
	)

	const averageWorkshopSessionsSecondsDuration =
		totalWorkshopSessionsSecondsDuration / totalWorkshopSessions
	const averageVisitSessionsSecondsDuration =
		totalVisitSessionsSecondsDuration / totalVisitSessions

	const formationSouhaiteeContactCustomFields =
		client.slug === IPAG_BUSINESS_SCHOOL_CLIENT_SLUG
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
	const formationSouhaiteeData = formationSouhaiteeContactCustomFields
		.map(field => {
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
						fill: '#EA570C',
					})
				}

				return acc
			},
			[] as Array<{name: string; total: number; fill: string}>,
		)
		.sort((a, b) => b.total - a.total)
	const top3FormationSouhaitee = formationSouhaiteeData.slice(0, 3)

	const niveauDetudesContactCustomFields =
		client.slug === IPAG_BUSINESS_SCHOOL_CLIENT_SLUG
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
						fill: '#EA570C',
					})
				}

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
	const medianTimeSpentAtEvent = calculateMedianTimeSpentSeconds(guests)
	const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
	const rsvpedYesCount = rsvpedGuests.filter(
		guest => guest.rsvp === Rsvp.YES,
	).length

	const averageTimeToRsvp = event.campaignSentAt
		? Math.round(
				rsvpedGuests.reduce(
					(acc, curr) =>
						acc + differenceInSeconds(curr.rsvpedAt!, event.campaignSentAt!),
					0,
				) / rsvpedGuests.length,
			)
		: null

	const attendedNumber = guests.filter(
		guest => guest.eventCheckIns.length > 0,
	).length

	const rsvpYesAttended = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length > 0,
	).length

	const rsvpYesAttendanceRatio = Math.round(
		rsvpedYesCount === 0 ? 0 : (rsvpYesAttended / rsvpedYesCount) * 100,
	)

	const noShowNumber = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length === 0,
	).length
	const noShowRate = Math.round(handleNaN(noShowNumber / rsvpedYesCount) * 100)

	return {
		guests,
		event,
		client,
		ipagClientId: IPAG_BUSINESS_SCHOOL_CLIENT_SLUG,
		averageTimeToRsvp,
		noShowNumber,
		noShowRate,
		rsvpedYesCount,
		attendedNumber,
		rsvpYesAttended,
		rsvpYesAttendanceRatio,
		medianTimeSpentAtEvent,
		totalGuestsWithVisits,
		aggregatedWorkshops,
		top3Workshops,
		totalWorkshopSessions,
		averageWorkshopSessionsSecondsDuration,
		aggregatedVisits,
		totalVisitSessions,
		averageVisitSessionsSecondsDuration,
		formationSouhaiteeData,
		niveauDetudesData,
		top3FormationSouhaitee,
		top3NiveauDetudes,
	}
}

export default function Analytics() {
	const {
		guests,
		client,
		ipagClientId,
		event,
		averageTimeToRsvp,
		noShowNumber,
		noShowRate,
		rsvpedYesCount,
		attendedNumber,
		rsvpYesAttendanceRatio,
		medianTimeSpentAtEvent,
		totalGuestsWithVisits,
		top3Workshops,
		totalWorkshopSessions,
		averageWorkshopSessionsSecondsDuration,
		totalVisitSessions,
		averageVisitSessionsSecondsDuration,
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
					<div className="grid md:grid-cols-2 gap-6">
						<div className="border p-6 pt-4 rounded-xl bg-gradient-to-tr from-primary/5 to-accent shadow-md">
							<div className="flex justify-between items-center mb-2">
								<h3>General</h3>
								<ChartLineData01Icon className="size-6" />
							</div>
							<div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
								<NumericalMetricCard
									title="Total RSVP'd Yes"
									value={rsvpedYesCount}
									className="col-span-1"
								/>

								<NumericalMetricCard
									title="Total Checked In"
									value={attendedNumber}
									className="col-span-1"
								/>

								<NumericalMetricCard
									title="Checked In / Going"
									value={`${rsvpYesAttendanceRatio}%`}
									className="col-span-1"
								/>

								<NumericalMetricCard
									title="Average time to RSVP"
									value={
										averageTimeToRsvp ? secondsToDhm(averageTimeToRsvp) : 'N/A'
									}
									className="col-span-1"
								/>

								<NumericalMetricCard
									title="% No Shows"
									value={`${noShowRate}%`}
									secondaryValue={noShowNumber}
									className="col-span-1"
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
									value={secondsToDhm(medianTimeSpentAtEvent)}
									className="col-span-1"
									onViewMore={() => setGuestTimeSpentDialogOpen(true)}
									viewMoreText="View by Guest"
								/>
							</div>
						</div>
						<div className="border p-6 pt-4 rounded-xl bg-gradient-to-tr from-primary/5 to-accent shadow-md">
							<div className="flex justify-between items-center mb-2">
								<h3>Visits</h3>
								<MentoringIcon className="size-6" />
							</div>
							<div className="grid gap-4 grid-cols-1 md:grid-cols-3">
								<NumericalMetricCard
									title="Total guests that completed a visit"
									value={totalGuestsWithVisits}
									className="col-span-1"
								/>
								<NumericalMetricCard
									title="Total visits"
									value={totalVisitSessions}
									className="col-span-1"
								/>

								<NumericalMetricCard
									title="Average visit duration"
									value={secondsToDhm(averageVisitSessionsSecondsDuration)}
									className="col-span-1"
								/>
							</div>
						</div>
					</div>
					<div className="border p-6 pt-4 rounded-xl bg-gradient-to-tr from-primary/5 to-accent shadow-md">
						<div className="flex justify-between items-center mb-2">
							<h3>Workshops</h3>
							<TeacherIcon className="size-6" />
						</div>
						<div className="grid gap-4 grid-cols-1 md:grid-cols-3 lg:grid-cols-4">
							<NumericalMetricCard
								title="Total workshops run"
								value={totalWorkshopSessions}
								className="col-span-1"
							/>

							<NumericalMetricCard
								title="Average workshops duration"
								value={secondsToDhm(averageWorkshopSessionsSecondsDuration)}
								className="col-span-1"
							/>

							<Card className="col-span-1 md:col-span-3 lg:col-span-4 flex flex-col bg-background">
								<CardHeader>
									<CardTitle>Best Performing Workshops</CardTitle>
								</CardHeader>
								<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
									{top3Workshops.length > 0 ? (
										<>
											<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
												{top3Workshops.map((workshop, index) => (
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
														total_attendance: {
															label: 'Attendance',
															color: 'hsl(var(--secondary-100))',
														},
													}}
												>
													<BarChart
														data={top3Workshops.map(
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
																top3Workshops.length === 0
																	? undefined
																	: [
																			0,
																			top3Workshops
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
															className="fill-primary"
														/>
														<Customized
															component={() => {
																return top3Workshops.length === 0 ? (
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
						</div>
					</div>
					<div className="border p-6 pt-4 rounded-xl bg-gradient-to-tr from-primary/5 to-accent shadow-md">
						<div className="flex justify-between items-center mb-2">
							<h3>Guests</h3>
							<UsersIcon className="size-6" />
						</div>
						<div className="flex flex-col gap-y-4">
							{client.slug === ipagClientId ? (
								<>
									<Card className="w-full flex flex-col bg-background">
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
																<ChartTooltip
																	content={<ChartTooltipContent />}
																/>
																<Bar
																	dataKey="total"
																	radius={[4, 4, 0, 0]}
																	className="fill-primary"
																/>
																<Customized
																	component={() => {
																		return formationSouhaiteeData.length ===
																			0 ? (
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
									<Card className="w-full flex flex-col bg-background">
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
																<ChartTooltip
																	content={<ChartTooltipContent />}
																/>
																<Bar
																	dataKey="total"
																	radius={[4, 4, 0, 0]}
																	className="fill-primary"
																/>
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
						</div>
					</div>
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
