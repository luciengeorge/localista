import {z} from 'zod'
import {type EventEventName} from './openpanel-events.client'
const projectId = process.env.OPENPANEL_PROJECT_ID

const environmentFilter = {
	name: 'environment',
	operator: 'is',
	value: [process.env.NODE_ENV],
}

class ApiRateLimiter {
	private queue: Array<() => Promise<any>> = []
	private processing = false
	private requestTimes: number[] = []
	private windowMs = 10000
	private maxRequests = 9

	async enqueue<T>(fn: () => Promise<T>): Promise<T> {
		return new Promise<T>((resolve, reject) => {
			this.queue.push(async () => {
				try {
					const result = await fn()
					resolve(result)
				} catch (error) {
					reject(error)
				}
			})

			if (!this.processing) {
				this.processQueue()
			}
		})
	}

	private async processQueue() {
		if (this.processing) return
		this.processing = true

		while (this.queue.length > 0) {
			const now = Date.now()
			this.requestTimes = this.requestTimes.filter(
				time => now - time < this.windowMs,
			)

			if (this.requestTimes.length >= this.maxRequests) {
				const oldestRequest = this.requestTimes[0]
				const waitTime = this.windowMs - (now - oldestRequest)
				await new Promise(resolve => setTimeout(resolve, waitTime + 100))
				continue
			}

			const nextRequest = this.queue.shift()
			if (nextRequest) {
				this.requestTimes.push(Date.now())
				await nextRequest()
			}
		}

		this.processing = false
	}
}

const apiLimiter = new ApiRateLimiter()

async function rateLimitedFetch(url: string, options?: RequestInit) {
	return apiLimiter.enqueue(() => fetch(url, options))
}

const AnalyticsEventSchema = z.object({
	id: z.string().uuid(),
	name: z.string(),
	deviceId: z.string(),
	profileId: z.string(),
	projectId: z.string(),
	sessionId: z.string().uuid(),
	createdAt: z.string().datetime(),
	country: z.string(),
	city: z.string(),
	os: z.string(),
	browser: z.string(),
	duration: z.number(),
	path: z.string(),
})

const AnalyticsResponseSchema = z.object({
	meta: z.object({
		count: z.number(),
		totalCount: z.number(),
		pages: z.number(),
		current: z.number(),
	}),
	data: z.array(AnalyticsEventSchema),
})

export async function getEventEvents(
	eventId: string,
	eventNames: (keyof typeof EventEventName)[],
) {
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
		const resp = await rateLimitedFetch(
			`https://api.openpanel.dev/export/events?project_id=${projectId}&events=${eventsQuery}`,
			{
				headers: {
					'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
					'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
				},
			},
		)

		const rawJSON = await resp.json()
		return AnalyticsResponseSchema.parse(rawJSON)
	} catch (err) {
		console.error('Error in getEventEvents:', err)
		throw err
	}
}

const ChartDataPointSchema = z.object({
	date: z
		.string()
		.refine(val => !isNaN(Date.parse(val)), {message: 'Invalid date format'}),
	count: z.number(),
})

const MetricsSchema = z.object({
	sum: z.number(),
	average: z.number(),
	min: z.number().nullable(),
	max: z.number().nullable(),
})

const SeriesItemSchema = z.object({
	id: z.string(),
	names: z.array(z.string()),
	event: z.object({
		name: z.string(),
	}),
	metrics: MetricsSchema,
	data: z.array(ChartDataPointSchema),
})

const ChartResponseSchema = z.object({
	series: z.array(SeriesItemSchema),
	metrics: MetricsSchema,
})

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
		const resp = await rateLimitedFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		const rawJSON = await resp.json()
		const parsedJSON = ChartResponseSchema.parse(rawJSON)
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
		const resp = await rateLimitedFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		const rawJSON = await resp.json()
		const parsedJSON = ChartResponseSchema.parse(rawJSON)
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
		const resp = await rateLimitedFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		const rawJSON = await resp.json()
		const parsedJSON = ChartResponseSchema.parse(rawJSON)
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

		const resp = await rateLimitedFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})

		if (!resp.ok) {
			throw new Error(`API request failed with status ${resp.status}`)
		}

		const rawJSON = await resp.json()
		const data = ChartResponseSchema.parse(rawJSON)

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
