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
	min: z.number(),
	max: z.number(),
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

export async function getEventScreenViews(
	eventId: string,
	{page}: {page: 'landing' | 'register'},
) {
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
		JSON.stringify([
			{name: 'os'},
			{name: 'browser'},
			{name: 'country'},
			{name: 'region'},
			{name: 'city'},
		]),
	)}&metric=count`
	const resp = await fetch(requestUrl, {
		headers: {
			'openpanel-client-id': process.env.OPENPANEL_ADMIN_CLIENT_ID,
			'openpanel-client-secret': process.env.OPENPANEL_ADMIN_SECRET,
		},
	})

	const rawJSON = await resp.json()
	console.log({rawJSON: JSON.stringify(rawJSON)})
	return ChartResponseSchema.parse(rawJSON)
}
