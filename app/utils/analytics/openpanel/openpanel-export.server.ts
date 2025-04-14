const projectId = process.env.OPENPANEL_PROJECT_ID
export async function getEventEvents(eventId: string, eventNames: string[]) {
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
	return await resp.json()
}
