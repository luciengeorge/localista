const environment = process.env.NODE_ENV ?? 'development'

export async function trackOpClientEvent(
	eventName: string,
	properties: Record<string, any> = {},
) {
	const endpoint = `${process.env.DOMAIN}/api/track-event`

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
