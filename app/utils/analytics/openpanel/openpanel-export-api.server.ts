import {z} from 'zod'
import {type EventEventName} from './openpanel-events.client'
const projectId = process.env.OPENPANEL_PROJECT_ID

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
		const eventsQuery = events.map(event => `event=${event}`).join('&')
		const resp = await rateLimitedFetch(
			`https://api.openpanel.dev/export/events?project_id=${projectId}&${eventsQuery}`,
			{
				headers: {
					'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
					'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
				},
			},
		)

		const rawJSON = await resp.json()
		console.log({rawJSON})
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
							]
						: [],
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
		console.log({rawJSON})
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
		console.log({rawJSON})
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
					name: 'screen_view',
					filters: [
						{
							name: 'path',
							operator: 'is',
							value: [path],
						},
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
		console.log({rawJSON})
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

export async function getAverageVisitDurationByPath(path: string) {
	try {
		const requestUrl = `https://api.openpanel.dev/export/charts?projectId=${projectId}&events=${encodeURIComponent(
			JSON.stringify([
				{
					name: 'page_duration',
					filters: [
						{
							name: 'path',
							operator: 'is',
							value: [path],
						},
					],
					segment: 'property_average',
					property: 'properties.duration',
				},
			]),
		)}`
		const resp = await rateLimitedFetch(requestUrl, {
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		})
		const rawJSON = await resp.json()
		console.log({rawJSON})
		const parsedJSON = ChartResponseSchema.parse(rawJSON)
		return parsedJSON.series[0]?.metrics.average || 0
	} catch (err) {
		console.error('Error in getAverageVisitDurationByPath:', err)
		throw err
	}
}
