import {invariantResponse} from '@epic-web/invariant'
import {
	Chatting01Icon,
	HourglassIcon,
	InboxDownloadIcon,
	InformationCircleIcon,
	PercentIcon,
	PieChartIcon,
	SaleTag01Icon,
	TeacherIcon,
	UserRemove02Icon,
	Watch01Icon,
} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {UsersIcon} from 'lucide-react'
import pluralize from 'pluralize'
import {
	Customized,
	Label,
	Pie,
	PieChart,
	ResponsiveContainer,
	Text,
} from 'recharts'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {H1} from '~/components/h1'
import {Button} from '~/components/ui/button'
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
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {PROD_DOMAIN} from '~/root'
import {present, unique} from '~/utils/array'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {formatTimeDuration} from '~/utils/misc'
import {handleNaN} from '~/utils/numbers.server'

export const handle = {
	breadcrumb: 'dashboard',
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
			content: `${PROD_DOMAIN}/events/${data?.event.id}/dashboard`,
		},
	]
}

type SalesPersonInfo = {
	id: string
	firstName: string
	lastName: string
	guestConversationsInfos: {
		guestId: string
		contactId: string
		firstName: string
		lastName: string
		conversationCount: number
		totalConversationDuration: number
	}[]
	conversationCount: number
	avgConversationDuration: number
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
			cancelledAt: true,
			_count: {
				select: {guests: true},
			},
		},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	const eventCancelled = event.cancelledAt !== null

	const eventFinished = new Date() > event.endDate

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId},
		select: {
			rsvp: true,
			rsvpedAt: true,
			eventCheckIns: true,
		},
	})
	const guestCount = guests.length

	const rsvpedGuests = guests.filter(guest => Boolean(guest.rsvpedAt))
	const rsvpedYesCount = rsvpedGuests.filter(
		guest => guest.rsvp === Rsvp.YES,
	).length
	const rsvpedMaybeCount = rsvpedGuests.filter(
		guest => guest.rsvp === Rsvp.MAYBE,
	).length
	const rsvpedNoCount = rsvpedGuests.filter(
		guest => guest.rsvp === Rsvp.NO,
	).length
	const rsvpCount = rsvpedGuests.length
	const averageRsvpDate = new Date(
		Math.round(
			rsvpedGuests.reduce((acc, curr) => acc + curr.rsvpedAt!.getTime(), 0) /
				rsvpedGuests.length,
		),
	)
	const averageTimeToRsvp =
		averageRsvpDate.getTime() -
		(event.campaignSentAt?.getTime() ?? new Date().getTime()) // ? ms

	const rsvpRate = Math.round(handleNaN(rsvpCount / guests.length) * 100)

	const attendedNumber = guests.filter(
		guest => guest.eventCheckIns.length > 0,
	).length

	const noShowNumber = guests.filter(
		guest => guest.rsvp === Rsvp.YES && guest.eventCheckIns.length === 0,
	).length
	const noShowRate = Math.round(handleNaN(noShowNumber / guests.length) * 100)

	const guestConversations = await prisma.guestConversation.findMany({
		where: {
			guest: {
				eventId,
			},
			endedAt: {
				not: null,
			},
		},
		select: {
			startedAt: true,
			endedAt: true,
			guest: {
				select: {
					id: true,
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
				},
			},
			user: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
				},
			},
		},
	})

	const salesPersonsInfos: SalesPersonInfo[] = []

	guestConversations.forEach(conversation => {
		const conversationDuration =
			conversation.endedAt!.getTime() - conversation.startedAt!.getTime()

		const existingSalesPersonInfo = salesPersonsInfos.find(
			info => info.id === conversation.user.id,
		)
		if (existingSalesPersonInfo) {
			const oldCount = existingSalesPersonInfo.conversationCount
			const newCount = ++existingSalesPersonInfo.conversationCount

			existingSalesPersonInfo.avgConversationDuration =
				(existingSalesPersonInfo.avgConversationDuration * oldCount +
					conversationDuration) /
				newCount

			const existingGuestConversationInfo =
				existingSalesPersonInfo.guestConversationsInfos.find(
					info => info.guestId === conversation.guest.id,
				)
			if (existingGuestConversationInfo) {
				existingGuestConversationInfo.conversationCount++
				existingGuestConversationInfo.totalConversationDuration +=
					conversationDuration
			} else {
				existingSalesPersonInfo.guestConversationsInfos.push({
					contactId: conversation.guest.contact.id,
					guestId: conversation.guest.id,
					firstName: conversation.guest.contact.firstName,
					lastName: conversation.guest.contact.lastName,
					conversationCount: 1,
					totalConversationDuration: conversationDuration,
				})
			}
		} else {
			salesPersonsInfos.push({
				id: conversation.user.id,
				firstName: conversation.user.firstName,
				lastName: conversation.user.lastName,
				guestConversationsInfos: [
					{
						contactId: conversation.guest.contact.id,
						guestId: conversation.guest.id,
						firstName: conversation.guest.contact.firstName,
						lastName: conversation.guest.contact.lastName,
						conversationCount: 1,
						totalConversationDuration: conversationDuration,
					},
				],
				conversationCount: 1,
				avgConversationDuration: conversationDuration,
			})
		}
	})

	const eventWorkshops = await prisma.workshop.findMany({
		where: {eventId},
		select: {
			id: true,
			title: true,
			description: true,
			sessions: {
				select: {
					id: true,
					startedAt: true,
					endedAt: true,
					host: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
						},
					},
					attendances: {
						select: {
							id: true,
							guest: {
								select: {
									contact: {
										select: {
											id: true,
											firstName: true,
											lastName: true,
										},
									},
								},
							},
						},
					},
				},
			},
		},
	})

	type SessionHost = {userId: string; firstName: string; lastName: string}
	type Guest = {id: string; firstName: string; lastName: string}
	type WorkshopInfo = {
		id: string
		title: string
		hosts: SessionHost[]
		avgSessionDuration: number
		avgSessionAttendance: number
		totalUniqueAttendees: number
		combinedSessionDuration: number
		sessions: {
			id: string
			host: SessionHost | null
			duration: number
			attendees: Guest[]
		}[]
	}

	const workshopInfos: WorkshopInfo[] = eventWorkshops.map(workshop => ({
		id: workshop.id,
		title: workshop.title,
		hosts: unique(
			present(
				workshop.sessions.map(s =>
					s.host
						? {
								userId: s.host.id,
								firstName: s.host.firstName,
								lastName: s.host.lastName,
							}
						: null,
				),
			),
		),
		avgSessionDuration: Math.round(
			workshop.sessions.reduce(
				(acc, curr) =>
					acc +
					(curr.startedAt && curr.endedAt
						? curr.endedAt.getTime() - curr.startedAt.getTime()
						: 0),
				0,
			) / workshop.sessions.length,
		),
		avgSessionAttendance: Math.round(
			workshop.sessions.reduce(
				(acc, curr) => acc + curr.attendances.length,
				0,
			) / workshop.sessions.length,
		),
		totalUniqueAttendees: unique(
			workshop.sessions.map(s =>
				s.attendances.map(a => ({
					id: a.guest.contact.id,
					firstName: a.guest.contact.firstName,
					lastName: a.guest.contact.lastName,
				})),
			),
		).length,
		combinedSessionDuration: workshop.sessions.reduce(
			(acc, curr) =>
				acc +
				(curr.startedAt && curr.endedAt
					? curr.endedAt.getTime() - curr.startedAt.getTime()
					: 0),
			0,
		),
		sessions: workshop.sessions.map(s => ({
			id: s.id,
			host: s.host
				? {
						userId: s.host.id,
						firstName: s.host.firstName,
						lastName: s.host.lastName,
					}
				: null,
			duration: 0,
			attendees: s.attendances.map(a => ({
				id: a.guest.contact.id,
				firstName: a.guest.contact.firstName,
				lastName: a.guest.contact.lastName,
			})),
		})),
	}))

	const mostAttendedWorkshop =
		workshopInfos.reduce<WorkshopInfo | null>((acc, curr) => {
			if (!acc || curr.totalUniqueAttendees > acc.totalUniqueAttendees)
				return curr
			return acc
		}, null)?.title ?? 'N/A'

	const avgWorkshopSessionDuration = handleNaN(
		Math.round(
			workshopInfos.reduce((acc, curr) => acc + curr.avgSessionDuration, 0) /
				workshopInfos.length,
		),
	)

	const totalWorkshopSessionsRun = workshopInfos.reduce(
		(acc, curr) => acc + curr.sessions.length,
		0,
	)
	const totalWorkshopSessionsDuration = workshopInfos.reduce(
		(acc, curr) => acc + curr.combinedSessionDuration,
		0,
	)
	const totalUniqueWorkshopAttendees = unique(
		workshopInfos
			.map(workshop => workshop.sessions.map(s => s.attendees))
			.flat(3),
	).length

	const workshopEngagementRate = handleNaN(
		Math.round((totalUniqueWorkshopAttendees / attendedNumber) * 100),
	)

	return {
		eventId,
		event,
		averageTimeToRsvp,
		guestCount,
		rsvpCount,
		rsvpedYesCount,
		rsvpedNoCount,
		rsvpedMaybeCount,
		rsvpRate,
		attendedNumber,
		noShowNumber,
		noShowRate,
		eventFinished,
		salesPersonsInfos,
		workshopInfos,
		mostAttendedWorkshop,
		avgWorkshopSessionDuration,
		totalWorkshopSessionsRun,
		totalWorkshopSessionsDuration,
		totalUniqueWorkshopAttendees,
		workshopEngagementRate,
		eventCancelled,
	}
}

export default function Dashboard() {
	const {
		event,
		averageTimeToRsvp,
		guestCount,
		rsvpRate,
		eventFinished,
		noShowNumber,
		noShowRate,
		rsvpCount,
		rsvpedYesCount,
		rsvpedNoCount,
		rsvpedMaybeCount,
		attendedNumber,
		salesPersonsInfos,
		workshopInfos,
		mostAttendedWorkshop,
		avgWorkshopSessionDuration,
		totalWorkshopSessionsRun,
		totalWorkshopSessionsDuration,
		totalUniqueWorkshopAttendees,
		workshopEngagementRate,
		eventCancelled,
	} = useLoaderData<typeof loader>()

	return (
		<>
			<div className="flex flex-col gap-y-4">
				<H1>Dashboard</H1>

				{!eventFinished ? <></> : null}

				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5">
					<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">
								Total Attendance
							</CardTitle>
							<UsersIcon />
						</CardHeader>
						<CardContent>
							<div className="text-2xl font-bold">{attendedNumber}</div>
						</CardContent>
					</Card>
					<Card className="lg:col-span-2 xl:col-span-1 flex flex-col justify-between">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">% RSVP'd</CardTitle>
							<InboxDownloadIcon />
						</CardHeader>
						<CardContent>
							<div className="text-2xl font-bold">{rsvpRate}%</div>
						</CardContent>
					</Card>
					<Card className="md:col-span-2 xl:col-span-1 flex flex-col justify-between">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">
								Average time to RSVP
							</CardTitle>
							<Watch01Icon />
						</CardHeader>
						<CardContent>
							<div className="text-2xl font-bold">
								{formatTimeDuration(averageTimeToRsvp) || 'N/A'}
							</div>
						</CardContent>
					</Card>
					<Card className="lg:col-span-3 xl:col-span-1 flex flex-col justify-between">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">% No Shows</CardTitle>
							<PercentIcon />
						</CardHeader>
						<CardContent>
							<div className="text-2xl font-bold">{noShowRate}%</div>
						</CardContent>
					</Card>
					<Card className="lg:col-span-3 xl:col-span-1 flex flex-col justify-between">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">No Shows</CardTitle>
							<UserRemove02Icon />
						</CardHeader>
						<CardContent>
							<div className="text-2xl font-bold">{noShowNumber}</div>
						</CardContent>
					</Card>
				</div>
				<div className="grid gap-4 grid-cols-7">
					<Card className="col-span-7 lg:col-span-3 xl:col-span-2">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle>RSVP's</CardTitle>
							<PieChartIcon />
						</CardHeader>
						<CardContent className="flex-1 pb-0">
							<ResponsiveContainer width="100%" height={350}>
								<ChartContainer
									config={{
										YES: {
											label: 'Going',
										},
										MAYBE: {
											label: 'Maybe',
										},
										NO: {
											label: 'Not Going',
										},
									}}
									className="mx-auto aspect-square max-h-[250px]"
								>
									<PieChart>
										<ChartTooltip
											cursor={false}
											content={<ChartTooltipContent hideLabel />}
										/>
										<Pie
											data={[
												{
													rsvped: 'YES',
													count: rsvpedYesCount,
													fill: '#34d399',
												},
												{
													rsvped: 'MAYBE',
													count: rsvpedMaybeCount,
													fill: '#9ca3af',
												},
												{
													rsvped: 'NO',
													count: rsvpedNoCount,
													fill: '#ef4444',
												},
											]}
											dataKey="count"
											nameKey="rsvped"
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
																	{rsvpCount}/{guestCount}
																</tspan>
																<tspan
																	x={viewBox.cx}
																	y={(viewBox.cy || 0) + 24}
																	className="fill-muted-foreground"
																>
																	Guests RSVP'd
																</tspan>
															</text>
														)
													}
												}}
											/>
										</Pie>
										<Customized
											component={() => {
												return rsvpCount === 0 ? (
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
					<Card className="col-span-7 lg:col-span-4 xl:col-span-5">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<div>
								<CardTitle>Conversations</CardTitle>
								<CardDescription>
									{salesPersonsInfos.length > 0 ? (
										<>See conversation info by salesperson below</>
									) : (
										<>No conversations found</>
									)}
								</CardDescription>
							</div>
							<SaleTag01Icon />
						</CardHeader>
						<CardContent>
							{salesPersonsInfos.map(salesPersonInfo => (
								<div
									key={`salesperson-${salesPersonInfo.id}`}
									className="group w-full flex items-center justify-between border bg-white rounded-md p-2"
								>
									<p className="font-heading text-foreground">
										{salesPersonInfo.firstName + ' ' + salesPersonInfo.lastName}
									</p>
									<div className="flex items-center gap-x-3">
										<div className="flex items-center gap-x-3">
											<TooltipProvider>
												<Tooltip>
													<TooltipTrigger>
														<HourglassIcon className="size-5" />
													</TooltipTrigger>
													<TooltipContent>
														Average conversation duration
													</TooltipContent>
												</Tooltip>
											</TooltipProvider>
											<p className="text-sm font-medium min-w-[50px]">
												{formatTimeDuration(
													salesPersonInfo.avgConversationDuration,
												)}
											</p>
										</div>

										<Dialog>
											<DialogTrigger className="w-fit outline-none">
												<TooltipProvider>
													<Tooltip>
														<TooltipTrigger>
															<Button
																type="button"
																variant="ghost"
																className="w-fit !text-sm !font-body !font-medium group-hover:!text-primary flex items-center gap-x-2"
															>
																{salesPersonInfo.conversationCount}
																<Chatting01Icon className="size-5" />
															</Button>
														</TooltipTrigger>
														<TooltipContent>See conversations</TooltipContent>
													</Tooltip>
												</TooltipProvider>
											</DialogTrigger>
											<DialogContent>
												<DialogHeader>
													<DialogTitle className="flex items-center gap-x-2">
														{salesPersonInfo.firstName +
															' ' +
															salesPersonInfo.lastName}
														{"'s "}
														Conversations
													</DialogTitle>
													<DialogDescription>
														See conversation info by guest below
													</DialogDescription>
												</DialogHeader>
												<ScrollArea className="max-h-[200px]">
													<div className="w-full flex flex-col">
														{salesPersonInfo.guestConversationsInfos.map(
															guestConversationInfo => (
																<Link
																	to={`/contacts?contactId=${guestConversationInfo.contactId}`}
																	target="_blank"
																	key={`guest-${guestConversationInfo.guestId}`}
																	className="group flex items-center justify-between font-body !text-foreground hover:bg-secondary-100 rounded-md p-2"
																>
																	<p className="font-heading text-foreground group-hover:text-primary">
																		{guestConversationInfo.firstName +
																			' ' +
																			guestConversationInfo.lastName}
																	</p>
																	<div className="flex items-center gap-x-3">
																		<div className="flex items-center gap-x-3">
																			<TooltipProvider>
																				<Tooltip>
																					<TooltipTrigger>
																						<Chatting01Icon className="size-5" />
																					</TooltipTrigger>
																					<TooltipContent>
																						Total conversations with guest
																					</TooltipContent>
																				</Tooltip>
																			</TooltipProvider>
																			<p className="font-medium w-[25px]">
																				{
																					guestConversationInfo.conversationCount
																				}
																			</p>
																		</div>

																		<div className="flex items-center gap-x-3">
																			<TooltipProvider>
																				<Tooltip>
																					<TooltipTrigger>
																						<HourglassIcon className="size-5" />
																					</TooltipTrigger>
																					<TooltipContent>
																						Combined conversation duration
																					</TooltipContent>
																				</Tooltip>
																			</TooltipProvider>
																			<p className="font-medium min-w-[50px]">
																				{formatTimeDuration(
																					guestConversationInfo.totalConversationDuration,
																				)}
																			</p>
																		</div>
																	</div>
																</Link>
															),
														)}
													</div>
												</ScrollArea>
											</DialogContent>
										</Dialog>
									</div>
								</div>
							))}
						</CardContent>
					</Card>
					<Card className="col-span-7 lg:col-span-5">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<div>
								<CardTitle>Workshops</CardTitle>
								<CardDescription>
									{workshopInfos.length > 0 ? (
										<>See workshop info below</>
									) : (
										<>No workshops found</>
									)}
								</CardDescription>
							</div>
							<TeacherIcon />
						</CardHeader>
						<CardContent className="flex flex-col gap-y-3 min-h-[350px]">
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Most Attended Workshop</p>
									<p className="text-lg font-medium">{mostAttendedWorkshop}</p>
								</div>
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Average Session Duration</p>
									<p className="text-lg font-medium">
										{formatTimeDuration(avgWorkshopSessionDuration)}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Total Sessions Run</p>
									<p className="text-lg font-medium">
										{totalWorkshopSessionsRun}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Total Session Duration</p>
									<p className="text-lg font-medium">
										{formatTimeDuration(totalWorkshopSessionsDuration)}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Total Unique Attendees</p>
									<p className="text-lg font-medium">
										{totalUniqueWorkshopAttendees}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-background border">
									<p className="text-xs">Workshop Engagement Rate</p>
									<p className="text-lg font-medium">
										{workshopEngagementRate}%
									</p>
								</div>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-4 border-t">
								{workshopInfos.map(workshopInfo => (
									<div
										key={`workshop-${workshopInfo.id}`}
										className="group w-full flex items-center justify-between border bg-white rounded-md p-2"
									>
										<p className="font-heading text-foreground text-xl">
											{workshopInfo.title}
										</p>
										<div className="flex items-center gap-x-3">
											<Dialog>
												<DialogTrigger className="w-fit outline-none">
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger>
																<Button
																	type="button"
																	variant="ghost"
																	className="w-fit !text-sm !font-body !font-medium group-hover:!text-primary flex items-center gap-x-2"
																>
																	<InformationCircleIcon className="size-5" />
																</Button>
															</TooltipTrigger>
															<TooltipContent>See workshop info</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</DialogTrigger>
												<DialogContent>
													<DialogHeader>
														<DialogTitle className="flex items-center gap-x-2">
															Workshop - {workshopInfo.title}
														</DialogTitle>
														<DialogDescription>
															{workshopInfo.sessions.length}{' '}
															{pluralize(
																'session',
																workshopInfo.sessions.length,
															)}
														</DialogDescription>
													</DialogHeader>
													<ScrollArea className="max-h-[200px]">
														<div className="grid grid-cols-2 gap-2">
															<div className="p-2 rounded-lg bg-background border">
																<p className="text-xs">
																	Average Session Duration
																</p>
																<p className="text-lg font-medium">
																	{formatTimeDuration(
																		workshopInfo.avgSessionDuration,
																	)}
																</p>
															</div>
															<div className="p-2 rounded-lg bg-background border">
																<p className="text-xs">
																	Average Session Attendance
																</p>
																<p className="text-lg font-medium">
																	{workshopInfo.avgSessionAttendance}
																</p>
															</div>
															<div className="p-2 rounded-lg bg-background border">
																<p className="text-xs">
																	Combined Session Duration
																</p>
																<p className="text-lg font-medium">
																	{formatTimeDuration(
																		workshopInfo.combinedSessionDuration,
																	)}
																</p>
															</div>
															<div className="p-2 rounded-lg bg-background border">
																<p className="text-xs">
																	Total Unique Attendees
																</p>
																<p className="text-lg font-medium">
																	{workshopInfo.totalUniqueAttendees}
																</p>
															</div>
														</div>
													</ScrollArea>
												</DialogContent>
											</Dialog>
										</div>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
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
