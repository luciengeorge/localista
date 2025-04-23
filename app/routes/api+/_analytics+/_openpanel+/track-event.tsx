import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {trackOpEvent} from '~/utils/analytics/openpanel/openpanel.server'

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

export async function loader({request}: LoaderFunctionArgs) {
	return new Response(JSON.stringify({status: 'success'}), {
		status: 200,
		headers: CORS_HEADERS,
	})
}

export async function action({request}: ActionFunctionArgs) {
	if (request.method === 'OPTIONS') {
		return new Response(null, {status: 204, headers: CORS_HEADERS})
	}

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
