import {RateLimiter} from '~/utils/web-http/rate-limiter'
import {ChartsResponseSchema, EventsResponseSchema} from './schemas'
const projectId = process.env.OPENPANEL_PROJECT_ID

const environmentFilter = {
	name: 'properties.environment',
	operator: 'is',
	value: [process.env.NODE_ENV],
}

const opAPILimiter = new RateLimiter({maxRequests: 9, timeframeMs: 10_000})

export async function getEventEvents(eventId: string, eventNames: string[]) {
	try {
		const events = eventNames.map(eventName => `${eventId}_${eventName}`)
		const eventsQuery = encodeURIComponent(
			JSON.stringify(
				events.map(event => ({
					name: event,
					filters: [environmentFilter],
				})),
			),
		)
		const resp = await opAPILimiter.enqueueFetch(
			`https://api.openpanel.dev/export/events?project_id=${projectId}&events=${eventsQuery}`,
			{
				headers: {
					'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
					'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
				},
			},
		)

		if (resp.status === 429) throw new Error('Rate limit exceeded')

		const rawJSON = await resp.json()
		return EventsResponseSchema.parse(rawJSON)
	} catch (err) {
		console.error('Error in getEventEvents:', err)
		throw err
	}
}

export async function getEventCount({
	event,
}: {
	event: {
		name: string
		filter?: {
			paramName: string
			operator:
				| 'is'
				| 'isNot'
				| 'contains'
				| 'doesNotContain'
				| 'startsWith'
				| 'endsWith'
				| 'regex'
			value: string | string[]
		}
	}
}) {
	try {
		const requestUrl = `https://api.openpanel.dev/export/charts?projectId=${projectId}&events=${encodeURIComponent(
			JSON.stringify([
				{
					name: event.name,
					filters: event.filter
						? [
								{
									name: event.filter.paramName,
									operator: event.filter.operator,
									value: event.filter.value,
								},
								environmentFilter,
							]
						: [environmentFilter],
				},
			]),
		)}&metric=count`
		const resp = await opAPILimiter.enqueueFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		if (resp.status === 429) throw new Error('Rate limit exceeded')

		const rawJSON = await resp.json()
		const parsedJSON = ChartsResponseSchema.parse(rawJSON)
		return parsedJSON.metrics.sum
	} catch (err) {
		console.error('Error in getEventCount:', err)
		throw err
	}
}

export async function getScreenViewCount({path}: {path: string}) {
	try {
		const requestUrl = `https://api.openpanel.dev/export/charts?projectId=${projectId}&events=${encodeURIComponent(
			JSON.stringify([
				{
					name: 'screen_view',
					filters: [
						{
							name: 'path',
							operator: 'is',
							value: [path],
						},
						environmentFilter,
					],
				},
			]),
		)}&metric=count`
		const resp = await opAPILimiter.enqueueFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		if (resp.status === 429) throw new Error('Rate limit exceeded')

		const rawJSON = await resp.json()
		const parsedJSON = ChartsResponseSchema.parse(rawJSON)
		return parsedJSON.metrics.sum
	} catch (err) {
		console.error('Error in getScreenViewCount:', err)
		throw err
	}
}

export async function getEventScreenViewsByParam({
	eventId,
	param,
	page,
}: {
	eventId: string
	param: string
	page: 'landing' | 'register'
}) {
	try {
		const path = `/events/p/${eventId}${page === 'register' ? '/register' : ''}`
		const requestUrl = `https://api.openpanel.dev/export/charts?projectId=${projectId}&events=${encodeURIComponent(
			JSON.stringify([
				{
					name: 'page_view',
					filters: [
						{
							name: 'path',
							operator: 'is',
							value: [path],
						},
						environmentFilter,
					],
				},
			]),
		)}&breakdowns=${encodeURIComponent(
			JSON.stringify([{name: param}]),
		)}&metric=count`
		const resp = await opAPILimiter.enqueueFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		if (resp.status === 429) throw new Error('Rate limit exceeded')

		const rawJSON = await resp.json()
		const parsedJSON = ChartsResponseSchema.parse(rawJSON)
		type Breakdown = Record<string, number>
		const visitsByParam: Breakdown = {}

		for (const series of parsedJSON.series) {
			const [value] = series.names
			const count = series.metrics.sum

			visitsByParam[value] = (visitsByParam[value] || 0) + count
		}
		return visitsByParam
	} catch (err) {
		console.error('Error in getEventScreenViewsByParam:', err)
		throw err
	}
}

// Define return type
type PageViewData = {
	totalViews: number
	avgDurationSeconds: number
	newVisitors: number
	newVisitorRatio: number
}

export async function getPageViewData(path: string): Promise<PageViewData> {
	try {
		const eventsParam = [
			{
				name: 'page_view',
				filters: [
					{
						name: 'path',
						operator: 'is',
						value: [path],
					},
					environmentFilter,
				],
			},
		]
		const breakdownsParam = [
			{name: 'properties.duration'},
			{name: 'properties.isNew'},
		]

		const requestUrl =
			`https://api.openpanel.dev/export/charts?projectId=${projectId}` +
			`&events=${encodeURIComponent(JSON.stringify(eventsParam))}` +
			`&breakdowns=${encodeURIComponent(JSON.stringify(breakdownsParam))}` +
			`&interval=day` +
			`&chartType=linear&metric=sum`

		const resp = await opAPILimiter.enqueueFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		if (resp.status === 429) throw new Error('Rate limit exceeded')

		if (!resp.ok) {
			throw new Error(`API request failed with status ${resp.status}`)
		}

		const rawJSON = await resp.json()
		const data = ChartsResponseSchema.parse(rawJSON)

		const totalViews = data.metrics.sum

		if (totalViews === 0) {
			return {
				totalViews: 0,
				avgDurationSeconds: 0,
				newVisitors: 0,
				newVisitorRatio: 0,
			}
		}

		const events = data.series.map(series => {
			const [durationStr, isNewStr] = series.id.split('-')
			return {
				duration: parseInt(durationStr, 10),
				isNew: isNewStr === 'true',
				count: series.metrics.sum,
			}
		})

		let totalDuration = 0
		for (const event of events) {
			totalDuration += event.duration * event.count
		}

		const avgDurationSeconds = Math.round(totalDuration / totalViews / 1000)
		const newVisitors = events
			.filter(event => event.isNew)
			.reduce((sum, event) => sum + event.count, 0)
		const newVisitorRatio = newVisitors / totalViews

		return {
			totalViews,
			avgDurationSeconds,
			newVisitors,
			newVisitorRatio,
		}
	} catch (err) {
		console.error('Error in getPageViewData:', err)
		throw err
	}
}
