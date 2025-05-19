import {trackOpEvent} from '@/utils/analytics/openpanel/openpanel.server'
import {z} from 'zod'
import type {Route} from './+types/track-event'

const EventSchema = z.object({
	eventName: z.string(),
	properties: z.record(z.string(), z.any()).optional(),
})

const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': '*',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Content-Type': 'application/json',
}

export async function loader({request}: Route.LoaderArgs) {
	if (request.method === 'OPTIONS') {
		return new Response(JSON.stringify({status: 'success'}), {
			status: 204,
			headers: CORS_HEADERS,
		})
	}
}

export async function action({request}: Route.ActionArgs) {
	try {
		const rawJson = await request.json()
		const parsedJson = EventSchema.parse(rawJson)

		await trackOpEvent(parsedJson.eventName, {
			properties: parsedJson.properties,
			request,
		})

		return new Response(JSON.stringify({status: 'success'}), {
			status: 200,
			headers: CORS_HEADERS,
		})
	} catch (err) {
		console.error('Track event error:', err)
		return new Response(JSON.stringify({status: 'error'}), {
			status: 500,
			headers: CORS_HEADERS,
		})
	}
}
