import {invariantResponse} from '@epic-web/invariant'
import {
	ChartAverageIcon,
	Clock05Icon,
	InboxDownloadIcon,
	PercentIcon,
	TeachingIcon,
	Timer01Icon,
	UserCheck02Icon,
} from '@hugeicons/react'
import {ReviewStatus, Rsvp, WorkshopType} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {differenceInSeconds} from 'date-fns'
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
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from '~/components/ui/chart'
import {Link} from '~/components/ui/link'
import {requireUser} from '~/utils/auth.server'
import {IPAG_BUSINESS_SCHOOL_CLIENT_SLUG} from '~/utils/client.server'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {
	IPAG_FORMATION_SOUHAITEE_CUSTOM_FIELD_ID,
	IPAG_NIVEAU_DETUDE_CUSTOM_FIELD_IDS,
} from '~/utils/custom_field/custom_field.server'
import {prisma} from '~/utils/db.server'
import {calculateMedianTimeSpent} from '~/utils/event.server'
import {formatTimeDuration, secondsToDhm} from '~/utils/misc'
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

	const totalNumberOfWorkshopSessions = await prisma.workshopSession.findMany({
		where: {
			workshop: {eventId, type: WorkshopType.WORKSHOP},
			attendances: {some: {}},
		},
		select: {
			id: true,
			workshop: {select: {id: true, title: true}},
			host: {select: {id: true, firstName: true, lastName: true}},
			startedAt: true,
			endedAt: true,
			_count: {
				select: {attendances: true},
			},
		},
		orderBy: {attendances: {_count: 'desc'}},
	})
	const totalNumberOfVisitSessions = await prisma.workshopSession.findMany({
		where: {
			workshop: {eventId, type: WorkshopType.VISIT},
			attendances: {some: {}},
		},
		select: {
			id: true,
			workshop: {select: {id: true, title: true}},
			host: {select: {id: true, firstName: true, lastName: true}},
			startedAt: true,
			endedAt: true,
			_count: {
				select: {attendances: true},
			},
		},
		orderBy: {attendances: {_count: 'desc'}},
	})
	const top3Workshops = totalNumberOfWorkshopSessions.slice(0, 3)
	const top3WorkshopsData = top3Workshops.map(session => ({
		title: session.workshop.title,
		attendanceCount: session._count.attendances,
		fill: '#EA570C',
	}))
	const totalWorkshopSessionsDurationInSeconds = totalNumberOfWorkshopSessions
		.filter(session => session.startedAt && session.endedAt)
		.reduce(
			(acc, curr) => acc + differenceInSeconds(curr.endedAt!, curr.startedAt!),
			0,
		)
	const averageWorkshopSessionsDurationInSeconds =
		totalWorkshopSessionsDurationInSeconds /
		totalNumberOfWorkshopSessions.length
	const totalVisitSessionsDurationInSeconds = totalNumberOfVisitSessions
		.filter(session => session.startedAt && session.endedAt)
		.reduce(
			(acc, curr) => acc + differenceInSeconds(curr.endedAt!, curr.startedAt!),
			0,
		)

	const averageVisitSessionsDurationInSeconds =
		totalVisitSessionsDurationInSeconds / totalNumberOfVisitSessions.length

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

	const eventCancelled = !!event.cancelledAt

	const eventFinished = new Date() > event.endDate

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId},
		select: {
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

	const medianTimeSpentAtEvent = calculateMedianTimeSpent(guests)
	const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
	const rsvpedYesCount = rsvpedGuests.filter(
		guest => guest.rsvp === Rsvp.YES,
	).length

	const averageTimeToRsvp = event.campaignSentAt
		? Math.round(
				rsvpedGuests.reduce(
					(acc, curr) =>
						acc + (curr.rsvpedAt!.getTime() - event.campaignSentAt!.getTime()),
					0,
				) / rsvpedGuests.length,
			)
		: null

	const attendedNumber = guests.filter(
		guest => guest.eventCheckIns.length > 0,
	).length

	const ratioCheckedInVsGoing = Math.round(
		rsvpedYesCount === 0 ? 0 : (attendedNumber / rsvpedYesCount) * 100,
	)

	const noShowNumber = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length === 0,
	).length
	const noShowRate = Math.round(handleNaN(noShowNumber / rsvpedYesCount) * 100)

	return {
		event,
		client,
		ipagClientId: IPAG_BUSINESS_SCHOOL_CLIENT_SLUG,
		averageTimeToRsvp,
		eventFinished,
		noShowNumber,
		noShowRate,
		rsvpedYesCount,
		attendedNumber,
		eventCancelled,
		ratioCheckedInVsGoing,
		medianTimeSpentAtEvent,
		totalNumberOfWorkshopSessions,
		top3Workshops,
		top3WorkshopsData,
		totalWorkshopSessionsDurationInSeconds,
		averageWorkshopSessionsDurationInSeconds,
		totalNumberOfVisitSessions,
		totalVisitSessionsDurationInSeconds,
		averageVisitSessionsDurationInSeconds,
		formationSouhaiteeData,
		niveauDetudesData,
		top3FormationSouhaitee,
		top3NiveauDetudes,
	}
}

export default function Analytics() {
	const {
		client,
		ipagClientId,
		event,
		averageTimeToRsvp,
		eventFinished,
		noShowNumber,
		noShowRate,
		rsvpedYesCount,
		attendedNumber,
		eventCancelled,
		ratioCheckedInVsGoing,
		medianTimeSpentAtEvent,
		totalNumberOfWorkshopSessions,
		top3Workshops,
		top3WorkshopsData,
		totalWorkshopSessionsDurationInSeconds,
		averageWorkshopSessionsDurationInSeconds,
		totalNumberOfVisitSessions,
		totalVisitSessionsDurationInSeconds,
		averageVisitSessionsDurationInSeconds,
		formationSouhaiteeData,
		niveauDetudesData,
		top3FormationSouhaitee,
		top3NiveauDetudes,
	} = useLoaderData<typeof loader>()

	return (
		<>
			<div className="flex flex-col gap-y-4">
				<H1>Event Analytics</H1>

				{!eventFinished ? <></> : null}

				<div className="border p-6 rounded-xl">
					<h3>Event</h3>
					<div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total Going
								</CardTitle>
								<UserCheck02Icon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{rsvpedYesCount} </div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total Checked In
								</CardTitle>
								<InboxDownloadIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{attendedNumber}</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Checked In / Going
								</CardTitle>
								<PercentIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{ratioCheckedInVsGoing}%
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Average time to RSVP
								</CardTitle>
								<Clock05Icon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold capitalize">
									{averageTimeToRsvp
										? formatTimeDuration(averageTimeToRsvp)
										: 'N/A'}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									% No Shows
								</CardTitle>
								<PercentIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{noShowRate}%{' '}
									<span className="text-base font-normal text-muted-foreground">
										({noShowNumber})
									</span>
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Median time spent
								</CardTitle>
								<Timer01Icon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{medianTimeSpentAtEvent}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
				<div className="border p-6 rounded-xl">
					<h3>Workshops</h3>
					<div className="grid gap-4 grid-cols-1 md:grid-cols-3">
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total workshops
								</CardTitle>
								<TeachingIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{totalNumberOfWorkshopSessions.length}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total workshops duration
								</CardTitle>
								<Timer01Icon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{secondsToDhm(totalWorkshopSessionsDurationInSeconds)}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Average workshops duration
								</CardTitle>
								<ChartAverageIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{secondsToDhm(averageWorkshopSessionsDurationInSeconds)}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total visits
								</CardTitle>
								<TeachingIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{totalNumberOfVisitSessions.length}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Total visits duration
								</CardTitle>
								<Timer01Icon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{secondsToDhm(totalVisitSessionsDurationInSeconds)}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 flex flex-col justify-between">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">
									Average visit duration
								</CardTitle>
								<ChartAverageIcon />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{secondsToDhm(averageVisitSessionsDurationInSeconds)}
								</div>
							</CardContent>
						</Card>
						<Card className="col-span-1 md:col-span-3 flex flex-col">
							<CardHeader>
								<CardTitle>Best Performing Workshops</CardTitle>
							</CardHeader>
							<CardContent className="grow grid grid-cols-1 lg:grid-cols-3 gap-y-2">
								{top3Workshops.length > 0 ? (
									<>
										<div className="space-y-2 max-h-96 overflow-y-auto col-span-1">
											{top3Workshops.map((session, index) => (
												<div
													key={session.workshop.id}
													className="relative group flex items-center font-body bg-white border !text-foreground hover:bg-secondary-100 rounded-md p-2"
												>
													<Link
														to={`/events/${event.id}/workshops/${session.workshop.id}/sessions/${session.id}`}
														className="absolute w-full h-full top-0 left-0"
													>
														<span className="sr-only">See workshop page</span>
													</Link>
													<div className="flex w-full items-center justify-between gap-x-2">
														<div>
															<span className="text-sm font-medium leading-none">
																{session.workshop.title}
															</span>

															<p className="text-xs text-muted-foreground font-normal font-body !normal-case">
																{session.host
																	? `Hosted by ${session.host.firstName} ${session.host.lastName}`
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
												<BarChart data={top3WorkshopsData}>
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
																		top3WorkshopsData.reduce(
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
				<div className="border p-6 rounded-xl">
					<h3>Guests</h3>
					<div className="flex flex-col gap-y-4">
						{client.slug === ipagClientId ? (
							<>
								<Card className="w-full flex flex-col">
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
															className="relative group flex items-center font-body bg-white border !text-foreground hover:bg-secondary-100 rounded-md p-2"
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
															<Bar
																dataKey="total"
																radius={[4, 4, 0, 0]}
																className="fill-primary"
															/>
															<Customized
																component={() => {
																	return formationSouhaiteeData.length === 0 ? (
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
												<p className="text-muted-foreground">
													No data available
												</p>
											</div>
										)}
									</CardContent>
								</Card>
								<Card className="w-full flex flex-col">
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
															className="relative group flex items-center font-body bg-white border !text-foreground hover:bg-secondary-100 rounded-md p-2"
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
															<Bar
																dataKey="total"
																radius={[4, 4, 0, 0]}
																className="fill-primary"
															/>
															<Customized
																component={() => {
																	return niveauDetudesData.length === 0 ? (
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

			<EventFloatingMenu
				eventId={event.id}
				guestCount={event._count.guests}
				cancelled={eventCancelled}
			/>
		</>
	)
}
