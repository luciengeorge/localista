import {z} from 'zod'
import {type EventEventName} from './openpanel-events.client'

const projectId = process.env.OPENPANEL_PROJECT_ID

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
	const events = eventNames.map(eventName => `${eventId}_${eventName}`)
	const eventsQuery = events.map(event => `event=${event}`).join('&')
	const resp = await fetch(
		`https://api.openpanel.dev/export/events?project_id=${projectId}&${eventsQuery}`,
		{
			headers: {
				'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
				'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
			},
		},
	)

	const rawJSON = await resp.json()
	return AnalyticsResponseSchema.parse(rawJSON)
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
	const resp = await fetch(requestUrl, {
		headers: {
			'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
			'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
		},
	})

	const rawJSON = await resp.json()
	const parsedJSON = ChartResponseSchema.parse(rawJSON)
	return parsedJSON.metrics.sum
}

export async function getScreenViewCount({path}: {path: string}) {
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
	const resp = await fetch(requestUrl, {
		headers: {
			'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
			'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
		},
	})

	const rawJSON = await resp.json()
	const parsedJSON = ChartResponseSchema.parse(rawJSON)
	return parsedJSON.metrics.sum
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
	const resp = await fetch(requestUrl, {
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
}

export async function getAverageVisitDurationByPath(path: string) {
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
	const resp = await fetch(requestUrl, {
		headers: {
			'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
			'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
		},
	})
	const rawJSON = await resp.json()
	const parsedJSON = ChartResponseSchema.parse(rawJSON)
	return parsedJSON.series[0].metrics.average
}
