import {invariantResponse} from '@epic-web/invariant'
import {
	DashboardSquareEditIcon,
	EyeIcon,
	ModernTvIcon,
	MouseLeftClick04Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {EventFloatingMenu} from '~/components/events/event-floating-menu'
import NumericalMetricCard from '~/components/numerical_metric_card'
import PieChartCard from '~/components/pie_chart_card'
import {H2} from '~/components/ui/heading'
import {type EventEventName} from '~/utils/analytics/openpanel/openpanel-events.client'
import {
	getEventEvents,
	getEventScreenViews,
} from '~/utils/analytics/openpanel/openpanel-export.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {MetricsGroup} from './event'

function getColorForOS(os: string): string {
	const colorMap: Record<string, string> = {
		windows: '#0078D6',
		macos: '#999999',
		ios: '#5FC9F8',
		android: '#A4C639',
		linux: '#FCC624',
		ubuntu: '#E95420',
		chromeos: '#4285F4',
	}

	const key = os.toLowerCase()
	return colorMap[key] ?? '#CCCCCC' // default/fallback color
}

function getColorForBrowser(browser: string): string {
	const colorMap: Record<string, string> = {
		chrome: '#1A73E8',
		firefox: '#FF7139',
		safari: '#00C4FF',
		edge: '#0A5EE0',
		opera: '#FF1B2D',
		brave: '#FB542B',
		vivaldi: '#C43C3C',
		ie: '#2F9DD2',
	}

	const key = browser.toLowerCase()
	return colorMap[key] ?? '#CCCCCC'
}

export const handle = {
	breadcrumb: 'Pages',
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const {id: eventId} = params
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

	const opEventData = await getEventEvents(eventId, [
		'register_click',
		'update_rsvp_click',
	])
	const eventIdSegmentRegex = new RegExp(`^${eventId}_`)
	const opEvents = opEventData.data.map(event => ({
		...event,
		name: event.name.replace(
			eventIdSegmentRegex,
			'',
		) as keyof typeof EventEventName,
	}))
	const registerClickCount = opEvents.filter(
		event => event.name === 'register_click',
	).length
	const updateRsvpClickCount = opEvents.filter(
		event => event.name === 'update_rsvp_click',
	).length

	const opPageViewData = await getEventScreenViews(eventId, {page: 'landing'})
	type Breakdown = Record<string, number>

	const breakdownByOS: Breakdown = {}
	const breakdownByBrowser: Breakdown = {}
	const breakdownByCountry: Breakdown = {}

	for (const series of opPageViewData.series) {
		const [os, browser, country] = series.names
		const count = series.metrics.sum

		breakdownByOS[os] = (breakdownByOS[os] || 0) + count
		breakdownByBrowser[browser] = (breakdownByBrowser[browser] || 0) + count
		breakdownByCountry[country] = (breakdownByCountry[country] || 0) + count
	}
	const landingPageVisitsByOS = Object.entries(breakdownByOS).map(
		([name, count]) => ({name, count, fill: getColorForOS(name)}),
	)
	const landingPageVisitsByBrowser = Object.entries(breakdownByBrowser).map(
		([name, count]) => ({name, count, fill: getColorForBrowser(name)}),
	)

	const landingPageVisitCount = opPageViewData.metrics.sum

	return {
		event,
		opEvents,
		registerClickCount,
		updateRsvpClickCount,
		landingPageVisitCount,
		landingPageVisitsByOS,
		landingPageVisitsByBrowser,
	}
}

export default function PagesAnalytics() {
	const {
		event,
		registerClickCount,
		updateRsvpClickCount,
		landingPageVisitCount,
		landingPageVisitsByOS,
		landingPageVisitsByBrowser,
	} = useLoaderData<typeof loader>()

	return (
		<>
			<div className="flex flex-col">
				<H2 className="mb-1 sm:mb-3">Pages Analytics</H2>
				<div className="flex flex-col gap-y-6">
					<MetricsGroup
						title="Landing Page"
						icon={ModernTvIcon}
						containerClassName="grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
					>
						<NumericalMetricCard
							value={landingPageVisitCount}
							icon={EyeIcon}
							title="# Total Visits"
							variant="compact"
							infoText="Total number of visits to the landing page"
						/>
						<NumericalMetricCard
							value={registerClickCount}
							icon={MouseLeftClick04Icon}
							title="# Register Button Clicks"
							variant="compact"
							infoText="Total number of clicks on the register button"
						/>
						<NumericalMetricCard
							value={`${landingPageVisitCount}%`}
							title="Register Conversion Rate"
							variant="compact"
							infoText="Percentage of visitors who clicked the register button"
						/>
						<NumericalMetricCard
							value={updateRsvpClickCount}
							icon={MouseLeftClick04Icon}
							title="# Update RSVP Button Clicks"
							variant="compact"
							infoText="Total number of clicks on the update RSVP button"
						/>
						<PieChartCard
							title="Total Visits by OS"
							data={landingPageVisitsByOS}
							className="col-span-1 md:col-span-2"
							showLegend
							legendLimit={5}
						/>
						<PieChartCard
							title="Total Visits by Browser"
							data={landingPageVisitsByBrowser}
							className="col-span-1 md:col-span-2"
							showLegend
							legendLimit={5}
						/>
					</MetricsGroup>
					<MetricsGroup
						title="Registration Page"
						icon={DashboardSquareEditIcon}
						containerClassName="grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
					>
						<NumericalMetricCard
							title="Placeholder"
							value={0}
							variant="compact"
						/>
					</MetricsGroup>
				</div>
			</div>
			<EventFloatingMenu
				eventId={event.id}
				eventType={event.type}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
			/>
		</>
	)
}
