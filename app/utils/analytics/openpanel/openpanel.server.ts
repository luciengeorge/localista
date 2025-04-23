import {getClientIPAddress} from 'remix-utils/get-client-ip-address'
const clientId = process.env.OPENPANEL_CLIENT_ID
const clientSecret = process.env.OPENPANEL_SECRET
const environment = process.env.NODE_ENV ?? 'development'

export async function trackOpEvent(
	eventName: string,
	{
		properties,
		request,
	}: {
		properties?: Record<string, unknown>
		request?: Request
	},
) {
	const userAgent = request?.headers.get('user-agent')
	const ip = request ? getClientIPAddress(request.headers) : undefined

	const resp = await fetch(`https://api.openpanel.dev/track`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'openpanel-client-id': clientId,
			'openpanel-client-secret': clientSecret,
			...(userAgent ? {'user-agent': userAgent} : {}),
			...(ip ? {'x-client-ip': ip} : {}),
		},
		body: JSON.stringify({
			type: 'track',
			payload: {
				name: eventName,
				properties: {environment, ...properties},
			},
		}),
	})
	return resp
}
