import {createCookieSessionStorage} from 'react-router'

export const NEW_EVENT_DATA_COOKIE_KEY = 'new_event_data'
export const NEW_EVENT_DATA_COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export const eventDataStorage = createCookieSessionStorage({
	cookie: {
		name: `lo_event`,
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.EVENT_STORAGE_SECRET],
		secure: process.env.NODE_ENV === 'production',
	},
})
