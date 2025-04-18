import {invariantResponse} from '@epic-web/invariant'
import {
	Cancel01Icon,
	DashboardSquareEditIcon,
	EyeIcon,
	HourglassIcon,
	MouseLeftClick04Icon,
	Tick01Icon,
} from '@hugeicons/react'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import VisitsByCountryCode from '~/components/events/visits-by-country-code'
import NumericalMetricCard from '~/components/numerical_metric_card'
import PieChartCard from '~/components/pie_chart_card'
import {
	getEventCount,
	getEventScreenViewsByParam,
	getPageViewData,
} from '~/utils/analytics/openpanel/openpanel-export-api.server'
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
	breadcrumb: 'Registration Page',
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
			type: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const [visitsByOS, visitsByBrowser, visitsByCountry, visitsByDevice] =
		await Promise.all([
			getEventScreenViewsByParam({eventId, page: 'register', param: 'os'}),
			getEventScreenViewsByParam({eventId, page: 'register', param: 'browser'}),
			getEventScreenViewsByParam({eventId, page: 'register', param: 'country'}),
			getEventScreenViewsByParam({eventId, page: 'register', param: 'device'}),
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

	const registerSubmitClickCount = await getEventCount({
		event: {name: `${eventId}_register_submit_click`},
	})
	const formAbandonedCount = await getEventCount({
		event: {name: `${eventId}_register_abandoned`},
	})
	const formSubmissionCount = await getEventCount({
		event: {name: `${eventId}_register_submit_success`},
	})

	const viewData = await getPageViewData(`/events/p/${eventId}/register`)

	const uniqueVisitorPercentage = handleNaN(
		Math.round((viewData.newVisitors / viewData.totalViews) * 100),
	)

	return {
		event,
		visitsByCountry,
		visitsByOSChartData,
		visitsByBrowserChartData,
		visitsByDeviceChartData,
		registerSubmitClickCount,
		viewData,
		formAbandonedCount,
		formSubmissionCount,
		uniqueVisitorPercentage,
	}
}

export default function RegisterPageAnalytics() {
	const {
		visitsByCountry,
		visitsByOSChartData,
		visitsByBrowserChartData,
		visitsByDeviceChartData,
		registerSubmitClickCount,
		viewData,
		formAbandonedCount,
		formSubmissionCount,
		uniqueVisitorPercentage,
	} = useLoaderData<typeof loader>()

	return (
		<MetricsGroup
			title="Registration Page"
			icon={DashboardSquareEditIcon}
			containerClassName="grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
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
				value={formSubmissionCount}
				icon={Tick01Icon}
				title="# Successful form submissions"
				variant="compact"
				infoText="Total number of successful form submissions"
			/>
			<NumericalMetricCard
				value={formAbandonedCount}
				icon={Cancel01Icon}
				title="# Form abandonements"
				variant="compact"
				infoText="Total number of form abandonements"
			/>
			<NumericalMetricCard
				value={registerSubmitClickCount}
				icon={MouseLeftClick04Icon}
				title="# Submit Button Clicks"
				variant="compact"
				infoText="Total number of submit attempts on the registration form"
			/>
			<PieChartCard
				title="Total Visits by OS"
				data={visitsByOSChartData}
				className="col-span-1 md:col-span-2"
				showLegend
				legendLimit={5}
			/>
			<PieChartCard
				title="Total Visits by Browser"
				data={visitsByBrowserChartData}
				className="col-span-1 md:col-span-2"
				showLegend
				legendLimit={5}
			/>
			<PieChartCard
				title="Total Visits by Device"
				data={visitsByDeviceChartData}
				className="col-span-1 md:col-span-2"
				showLegend
				legendLimit={5}
			/>
			<VisitsByCountryCode
				visitsByCountry={visitsByCountry}
				className="col-span-1 md:col-span-2"
			/>
		</MetricsGroup>
	)
}
