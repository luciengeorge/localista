import {createCookieSessionStorage} from '@remix-run/node'

export const eventIdKey = 'eventId'
export const channelKey = 'channel'
export const typeKey = 'type'
export const templateIdKey = 'templateId'
export const skippedKey = 'skipped'

export const templateSessionStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_template',
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		secrets: [process.env.TEMPLATE_SECRET],
	},
})
