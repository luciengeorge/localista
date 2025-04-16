import {invariantResponse} from '@epic-web/invariant'
import {
	DashboardSquareEditIcon,
	EyeIcon,
	HourglassIcon,
	ModernTvIcon,
	MouseLeftClick04Icon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {EventFloatingMenu} from '~/components/events/event-floating-menu'
import NumericalMetricCard from '~/components/numerical_metric_card'
import PieChartCard from '~/components/pie_chart_card'
import {H2} from '~/components/ui/heading'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {
	getAverageVisitDurationByPath,
	getEventCount,
	getEventScreenViewsByParam,
	getScreenViewCount,
} from '~/utils/analytics/openpanel/openpanel-export-api.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import VisitsByCountryCode from '../../../../components/events/visits-by-country-code'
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

	const [registerClickCount, updateRsvpClickCount] = await Promise.all([
		getEventCount({event: {name: `${eventId}_register_click`}}),
		getEventCount({event: {name: `${eventId}_update_rsvp_click`}}),
	])

	const landingPageVisitCount = await getScreenViewCount({
		path: `/events/p/${eventId}`,
	})

	const batchedLandingPageVisitByParamQueries = [
		getEventScreenViewsByParam({eventId, page: 'landing', param: 'os'}),
		getEventScreenViewsByParam({eventId, page: 'landing', param: 'browser'}),
		getEventScreenViewsByParam({eventId, page: 'landing', param: 'country'}),
		getEventScreenViewsByParam({eventId, page: 'landing', param: 'device'}),
	]

	const [
		landingPageVisitsByOS,
		landingPageVisitsByBrowser,
		landingPageVisitsByCountry,
		landingPageVisitsByDevice,
	] = await Promise.all(batchedLandingPageVisitByParamQueries)

	const landingPageVisitsByOSChartData = Object.entries(
		landingPageVisitsByOS,
	).map(([name, count]) => ({name, count, fill: getColorForOS(name)}))
	const landingPageVisitsByBrowserChartData = Object.entries(
		landingPageVisitsByBrowser,
	).map(([name, count]) => ({name, count, fill: getColorForBrowser(name)}))
	const landingPageVisitsByDeviceChartData = Object.entries(
		landingPageVisitsByDevice,
	).map(([name, count]) => ({name, count, fill: getColorForDevice(name)}))

	const registerPageVisitCount = await getScreenViewCount({
		path: `/events/p/${eventId}/register`,
	})

	const batchedRegisterPageVisitByParamQueries = [
		getEventScreenViewsByParam({eventId, page: 'register', param: 'os'}),
		getEventScreenViewsByParam({eventId, page: 'register', param: 'browser'}),
		getEventScreenViewsByParam({eventId, page: 'register', param: 'country'}),
		getEventScreenViewsByParam({eventId, page: 'register', param: 'device'}),
	]

	const [
		registerPageVisitsByOS,
		registerPageVisitsByBrowser,
		registerPageVisitsByCountry,
		registerPageVisitsByDevice,
	] = await Promise.all(batchedRegisterPageVisitByParamQueries)

	const registerPageVisitsByOSChartData = Object.entries(
		registerPageVisitsByOS,
	).map(([name, count]) => ({name, count, fill: getColorForOS(name)}))
	const registerPageVisitsByBrowserChartData = Object.entries(
		registerPageVisitsByBrowser,
	).map(([name, count]) => ({name, count, fill: getColorForBrowser(name)}))
	const registerPageVisitsByDeviceChartData = Object.entries(
		registerPageVisitsByDevice,
	).map(([name, count]) => ({name, count, fill: getColorForDevice(name)}))

	const registerSubmitClickCount = await getEventCount({
		event: {name: `${eventId}_register_submit_click`},
	})

	const averageLandingPageVisitDuration = Math.round(
		(await getAverageVisitDurationByPath(`/events/p/${eventId}`)) / 1000,
	)

	const averageRegistrationPageVisitDuration = Math.round(
		(await getAverageVisitDurationByPath(`/events/p/${eventId}/register`)) /
			1000,
	)

	return {
		event,
		registerClickCount,
		updateRsvpClickCount,
		landingPageVisitCount,
		landingPageVisitsByOSChartData,
		landingPageVisitsByBrowserChartData,
		landingPageVisitsByDeviceChartData,
		landingPageVisitsByCountry,
		averageLandingPageVisitDuration,
		registerPageVisitCount,
		registerPageVisitsByCountry,
		registerPageVisitsByOSChartData,
		registerPageVisitsByBrowserChartData,
		registerPageVisitsByDeviceChartData,
		registerSubmitClickCount,
		averageRegistrationPageVisitDuration,
	}
}

export default function PagesAnalytics() {
	const {
		event,
		registerClickCount,
		updateRsvpClickCount,
		landingPageVisitCount,
		landingPageVisitsByOSChartData,
		landingPageVisitsByBrowserChartData,
		landingPageVisitsByDeviceChartData,
		landingPageVisitsByCountry,
		averageLandingPageVisitDuration,
		registerPageVisitCount,
		registerPageVisitsByCountry,
		registerPageVisitsByOSChartData,
		registerPageVisitsByBrowserChartData,
		registerPageVisitsByDeviceChartData,
		registerSubmitClickCount,
		averageRegistrationPageVisitDuration,
	} = useLoaderData<typeof loader>()

	const [currentTab, setCurrentTab] = useQueryState('tab')

	return (
		<>
			<div className="flex flex-col">
				<H2 className="mb-1 sm:mb-3">Pages Analytics</H2>
				<Tabs value={currentTab ?? 'landing'} onValueChange={setCurrentTab}>
					<TabsList>
						<TabsTrigger value="landing">Landing Page</TabsTrigger>
						<TabsTrigger value="registration">Registration Page</TabsTrigger>
					</TabsList>
					<TabsContent value="landing">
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
								value={`${averageLandingPageVisitDuration}s`}
								icon={HourglassIcon}
								title="Average Visit Duration"
								variant="compact"
								infoText="Average time spent on the landing page (in seconds)"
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
								data={landingPageVisitsByOSChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<PieChartCard
								title="Total Visits by Browser"
								data={landingPageVisitsByBrowserChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<PieChartCard
								title="Total Visits by Device"
								data={landingPageVisitsByDeviceChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<VisitsByCountryCode
								visitsByCountry={landingPageVisitsByCountry}
								className="col-span-1 md:col-span-2"
							/>
						</MetricsGroup>
					</TabsContent>
					<TabsContent value="registration">
						<MetricsGroup
							title="Registration Page"
							icon={DashboardSquareEditIcon}
							containerClassName="grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
						>
							<NumericalMetricCard
								value={registerPageVisitCount}
								icon={EyeIcon}
								title="# Total Visits"
								variant="compact"
								infoText="Total number of visits to the landing page"
							/>
							<NumericalMetricCard
								value={`${averageRegistrationPageVisitDuration}s`}
								icon={HourglassIcon}
								title="Average Visit Duration"
								variant="compact"
								infoText="Average time spent on the landing page (in seconds)"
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
								data={registerPageVisitsByOSChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<PieChartCard
								title="Total Visits by Browser"
								data={registerPageVisitsByBrowserChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<PieChartCard
								title="Total Visits by Device"
								data={registerPageVisitsByDeviceChartData}
								className="col-span-1 md:col-span-2"
								showLegend
								legendLimit={5}
							/>
							<VisitsByCountryCode
								visitsByCountry={registerPageVisitsByCountry}
								className="col-span-1 md:col-span-2"
							/>
						</MetricsGroup>
					</TabsContent>
				</Tabs>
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
