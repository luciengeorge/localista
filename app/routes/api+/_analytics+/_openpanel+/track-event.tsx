import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {cors} from 'remix-utils/cors'
import {z} from 'zod'
import {trackOpEvent} from '~/utils/analytics/openpanel/openpanel.server'

// CORS headers
const CORS_OPTIONS = {
	origin: true,
	methods: ['POST', 'OPTIONS'],
	credentials: true,
	maxAge: 86400,
}

const EventSchema = z.object({
	eventName: z.string(),
	properties: z.record(z.string(), z.any()).optional(),
})

export async function loader({request}: LoaderFunctionArgs) {
	const response = new Response(null, {status: 200})
	await cors(request, response, CORS_OPTIONS)
	return response
}

export async function action({request}: ActionFunctionArgs) {
	try {
		const rawJson = await request.json()
		const parsedJson = EventSchema.parse(rawJson)

		await trackOpEvent(parsedJson.eventName, {
			properties: parsedJson.properties,
			request,
		})

		const response = json({status: 'success'})
		await cors(request, response, CORS_OPTIONS)
		return response
	} catch (err) {
		console.error('Track event error:', err)
		const response = json({status: 'error'})
		await cors(request, response, CORS_OPTIONS)
		return response
	}
}
