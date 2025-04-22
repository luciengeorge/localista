import {z} from 'zod'

// ? https://openpanel.dev/docs/api/export#events

const EventSchema = z.object({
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

const EventsResponseSchema = z.object({
	meta: z.object({
		count: z.number(),
		totalCount: z.number(),
		pages: z.number(),
		current: z.number(),
	}),
	data: z.array(EventSchema),
})

// ? https://openpanel.dev/docs/api/export#charts

const DataPointSchema = z.object({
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
	data: z.array(DataPointSchema),
})

const ChartsResponseSchema = z.object({
	series: z.array(SeriesItemSchema),
	metrics: MetricsSchema,
})

export {ChartsResponseSchema, EventsResponseSchema}
