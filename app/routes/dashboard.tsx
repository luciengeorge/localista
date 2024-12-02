import {
	InboxDownloadIcon,
	PercentIcon,
	UserGroupIcon,
	UserRemove02Icon,
} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {
	getCheckinsByCheckedInAtMonth,
	getRsvpsByResponse,
} from '@prisma/client/sql'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {format} from 'date-fns'
import pluralize from 'pluralize'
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
import {H1} from '~/components/h1'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from '~/components/ui/chart'
import {PROD_DOMAIN} from '~/root'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const handle = {
	breadcrumb: 'Dashboard',
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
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
			title: 'Dashboard | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Dashboard | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/dashboard`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const rsvps = await prisma.guest.count({
		where: {
			event: {clientId: client.id, draft: false},
			OR: [{rsvp: Rsvp.YES}, {rsvp: Rsvp.MAYBE}],
		},
	})

	const guestCount = await prisma.guest.count({
		where: {
			event: {clientId: client.id, draft: false},
		},
	})
	const rsvpsByResponse = await prisma.$queryRawTyped(
		getRsvpsByResponse(client.id),
	)

	const checkins = await prisma.guest.count({
		where: {
			event: {clientId: client.id, draft: false},
			eventCheckIns: {some: {}},
		},
	})

	const noshows = await prisma.guest.count({
		where: {
			event: {clientId: client.id, draft: false},
			OR: [{rsvp: Rsvp.YES}, {rsvp: Rsvp.MAYBE}],
			eventCheckIns: {none: {}},
		},
	})

	const events = await prisma.event.findMany({
		where: {clientId: client.id, endDate: {gte: new Date()}, draft: false},
		select: {
			id: true,
			title: true,
			user: {select: {id: true, firstName: true, lastName: true}},
			_count: {select: {guests: true}},
		},
		orderBy: {startDate: 'desc'},
	})

	const checkInsPerMonth = await prisma.$queryRawTyped(
		getCheckinsByCheckedInAtMonth(client.id),
	)

	const noShowsPercentage =
		rsvps === 0 ? 0 : Math.round((noshows / rsvps) * 100)
	return {
		rsvps,
		checkins,
		noshows,
		noShowsPercentage,
		events,
		checkInsPerMonth,
		rsvpsByResponse,
		guestCount,
	}
}

export default function Dashboard() {
	const {
		rsvps,
		checkins,
		noshows,
		noShowsPercentage,
		events,
		checkInsPerMonth,
		rsvpsByResponse,
		guestCount,
	} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col grow gap-4">
			<H1>Dashboard</H1>
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total RSVPs</CardTitle>
						<InboxDownloadIcon />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{rsvps}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">
							Event Participations
						</CardTitle>
						<UserGroupIcon />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{checkins}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">No Shows</CardTitle>
						<UserRemove02Icon />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{noshows}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">% of No Shows</CardTitle>
						<PercentIcon />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{noShowsPercentage}%</div>
					</CardContent>
				</Card>
			</div>
			<div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-7">
				<Card className="col-span-4 lg:col-span-4 2xl:col-span-3 flex flex-col">
					<CardHeader>
						<CardTitle>Check-ins per month</CardTitle>
					</CardHeader>
					<CardContent className="grow">
						<ResponsiveContainer width="100%" className="min-h-[300px]">
							<ChartContainer
								config={{
									total_checkins: {
										label: 'Check-ins',
										color: 'hsl(var(--secondary-100))',
									},
								}}
							>
								<BarChart data={checkInsPerMonth}>
									<XAxis
										dataKey="month"
										stroke="#292929"
										fontSize={12}
										tickLine={false}
										axisLine={false}
										tickFormatter={value => format(value, 'MMM yyyy')}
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
											checkInsPerMonth.length === 0
												? undefined
												: [
														0,
														checkInsPerMonth.reduce(
															(max, item) =>
																Math.max(max, item.total_checkins || 0),
															0,
														),
													]
										}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar
										dataKey="total_checkins"
										radius={[4, 4, 0, 0]}
										className="fill-primary"
									/>
									<Customized
										component={() => {
											return checkInsPerMonth.length === 0 ? (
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
					</CardContent>
				</Card>
				<Card className="col-span-4 lg:col-span-3 2xl:col-span-2 flex flex-col">
					<CardHeader>
						<CardTitle>RSVPs</CardTitle>
					</CardHeader>
					<CardContent className="grow pb-0">
						<ResponsiveContainer width="100%">
							<ChartContainer
								config={{
									YES: {
										label: 'Going',
									},
									NO: {
										label: 'Not going',
									},
									MAYBE: {
										label: 'Maybe',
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
										data={rsvpsByResponse}
										dataKey="count"
										nameKey="rsvp"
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
																{guestCount}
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
											return rsvpsByResponse.length === 0 ? (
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
				<Card className="col-span-4 lg:col-span-7 2xl:col-span-2 flex flex-col">
					<CardHeader>
						<CardTitle>Recent Events</CardTitle>
						<CardDescription>
							{events.length === 0 ? (
								<>You have no upcoming events</>
							) : (
								<>You have {events.length} upcoming events</>
							)}
						</CardDescription>
					</CardHeader>
					<CardContent className="grow p-1 sm:p-4">
						<div className="space-y-4 max-h-96 overflow-y-auto">
							{events.map(event => (
								<Link
									to={`/events/${event.id}`}
									className="flex items-center font-body !text-foreground hover:bg-secondary-100 rounded-md p-2"
									key={event.id}
								>
									<div className="size-9 rounded-full bg-secondary-100 flex items-center justify-center text-sm font-heading text-foreground">
										{event.user.firstName[0]}
										{event.user.lastName[0]}
									</div>
									<div className="ml-4 space-y-1">
										<p className="text-sm font-medium leading-none">
											{event.title}
										</p>
										<p className="text-sm text-muted-foreground font-normal font-body !normal-case">
											Hosted by {event.user.firstName} {event.user.lastName}
										</p>
									</div>
									<div className="ml-auto font-medium text-foreground font-heading uppercase">
										{event._count.guests}{' '}
										{pluralize('guest', event._count.guests)}
									</div>
								</Link>
							))}
						</div>
					</CardContent>
					<CardFooter className="justify-end">
						<Link to="/events">View all events</Link>
					</CardFooter>
				</Card>
			</div>
		</div>
	)
}
