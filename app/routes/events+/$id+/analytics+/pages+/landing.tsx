import {invariantResponse} from '@epic-web/invariant'
import {
	EyeIcon,
	HourglassIcon,
	ModernTvIcon,
	MouseLeftClick04Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {useState} from 'react'
import VisitsByCountryCode from '~/components/events/visits-by-country-code'
import NumericalMetricCard from '~/components/numerical_metric_card'
import PieChartCard from '~/components/pie_chart_card'
import {Card, CardContent, CardHeader, CardTitle} from '~/components/ui/card'
import {Tabs, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {
	getEventCount,
	getEventScreenViewsByParam,
	getPageViewData,
} from '~/utils/analytics/openpanel/export-api.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {handleNaN} from '~/utils/misc/numbers'
import {MetricsGroup} from '../event'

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

function getColorForDevice(device: string): string {
	const colorMap: Record<string, string> = {
		desktop: '#4CAF50',
		mobile: '#FF9800',
		tablet: '#9C27B0',
		tv: '#3F51B5',
		console: '#607D8B',
		wearable: '#E91E63',
	}

	const key = device.toLowerCase()
	return colorMap[key] ?? '#CCCCCC'
}

export const handle = {
	breadcrumb: 'Landing Page',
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

	const [visitsByOS, visitsByBrowser, visitsByCountry, visitsByDevice] =
		await Promise.all([
			getEventScreenViewsByParam({eventId, page: 'landing', param: 'os'}),
			getEventScreenViewsByParam({eventId, page: 'landing', param: 'browser'}),
			getEventScreenViewsByParam({eventId, page: 'landing', param: 'country'}),
			getEventScreenViewsByParam({eventId, page: 'landing', param: 'device'}),
		])

	const visitsByOSChartData = Object.entries(visitsByOS).map(
		([name, count]) => ({name, count, fill: getColorForOS(name)}),
	)

	const visitsByBrowserChartData = Object.entries(visitsByBrowser).map(
		([name, count]) => ({name, count, fill: getColorForBrowser(name)}),
	)

	const visitsByDeviceChartData = Object.entries(visitsByDevice).map(
		([name, count]) => ({name, count, fill: getColorForDevice(name)}),
	)

	const viewData = await getPageViewData(`/events/p/${eventId}`)

	const uniqueVisitorPercentage = handleNaN(
		Math.round((viewData.newVisitors / viewData.totalViews) * 100),
	)

	const [registerClickCount, updateRsvpClickCount] = await Promise.all([
		getEventCount({event: {name: `${eventId}_register_click`}}),
		getEventCount({event: {name: `${eventId}_update_rsvp_click`}}),
	])

	const registerConversionRate = handleNaN(
		Math.round((registerClickCount / viewData.totalViews) * 100),
	)

	return {
		visitsByOSChartData,
		visitsByBrowserChartData,
		visitsByDeviceChartData,
		visitsByCountry,
		viewData,
		registerClickCount,
		updateRsvpClickCount,
		registerConversionRate,
		uniqueVisitorPercentage,
	}
}

export default function Analytics() {
	const {
		visitsByOSChartData,
		visitsByBrowserChartData,
		visitsByDeviceChartData,
		visitsByCountry,
		viewData,
		registerClickCount,
		updateRsvpClickCount,
		registerConversionRate,
		uniqueVisitorPercentage,
	} = useLoaderData<typeof loader>()
	type PieChartBreakdown = 'os' | 'browser' | 'device'
	const [pieChartBreakdown, setPieChartBreakdown] =
		useState<PieChartBreakdown>('os')
	return (
		<MetricsGroup
			title="Landing Page"
			icon={ModernTvIcon}
			containerClassName="w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
		>
			<NumericalMetricCard
				value={viewData.totalViews}
				icon={EyeIcon}
				title="# Total Visits"
				variant="compact"
				infoText="Total number of visits to the landing page"
			/>
			<NumericalMetricCard
				value={viewData.newVisitors}
				icon={EyeIcon}
				title="Total Unique Visits"
				variant="compact"
				infoText="Total number of unique (new user) visits to the landing page"
			/>
			<NumericalMetricCard
				value={`${uniqueVisitorPercentage}%`}
				title="Unique Visit Percentage"
				variant="compact"
				infoText="Percentage of unique visits to total visits"
			/>
			<NumericalMetricCard
				value={`${viewData.avgDurationSeconds}s`}
				icon={HourglassIcon}
				title="Average Visit Duration"
				variant="compact"
				infoText="Average active time spent on the landing page (in seconds)"
			/>
			<NumericalMetricCard
				value={registerClickCount}
				icon={MouseLeftClick04Icon}
				title="# Register Button Clicks"
				variant="compact"
				infoText="Total number of clicks on the register button"
			/>
			<NumericalMetricCard
				value={`${registerConversionRate}%`}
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

			<Card className="bg-white rounded-lg col-span-1 md:col-span-2">
				<CardHeader className="pb-2">
					<CardTitle>Total Visit Breakdowns</CardTitle>
					<Tabs
						value={pieChartBreakdown}
						onValueChange={value =>
							setPieChartBreakdown(value as 'os' | 'browser' | 'device')
						}
						className="mb-4"
					>
						<TabsList className="grid w-full grid-cols-3">
							<TabsTrigger value="os">OS</TabsTrigger>
							<TabsTrigger value="browser">Browser</TabsTrigger>
							<TabsTrigger value="device">Device</TabsTrigger>
						</TabsList>
					</Tabs>
				</CardHeader>
				<CardContent>
					{pieChartBreakdown === 'os' ? (
						<PieChartCard
							title="Total Visits by OS"
							data={visitsByOSChartData}
							className="bg-accent col-span-1 md:col-span-2"
							showLegend
							legendLimit={5}
						/>
					) : pieChartBreakdown === 'browser' ? (
						<PieChartCard
							title="Total Visits by Browser"
							data={visitsByBrowserChartData}
							className="bg-accent col-span-1 md:col-span-2"
							showLegend
							legendLimit={5}
						/>
					) : (
						<PieChartCard
							title="Total Visits by Device"
							data={visitsByDeviceChartData}
							className="bg-accent col-span-1 md:col-span-2"
							showLegend
							legendLimit={5}
						/>
					)}
				</CardContent>
			</Card>

			<VisitsByCountryCode
				visitsByCountry={visitsByCountry}
				className="col-span-1 md:col-span-2"
			/>
		</MetricsGroup>
	)
}
