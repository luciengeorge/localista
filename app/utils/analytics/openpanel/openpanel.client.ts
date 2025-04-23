const environment = process.env.NODE_ENV ?? 'development'

export async function trackOpClientEvent(
	eventName: string,
	properties: Record<string, any> = {},
) {
	console.log('TRACKING EVENT:', {eventName, properties})
	const endpoint =
		environment === 'production'
			? 'https://app.localista.ai/api/track-event'
			: 'http://localhost:3000/api/track-event'

	const resp = await fetch(endpoint, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			eventName,
			properties,
		}),
	})

	return resp
}
