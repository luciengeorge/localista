import {createCookieSessionStorage} from '@remix-run/node'

export const CLIENT_STORAGE_KEY = 'clientId'
export const clientStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_client',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.SESSION_SECRET],
		secure: process.env.NODE_ENV === 'production',
		domain: process.env.NODE_ENV === 'production' ? '.localista.ai' : undefined,
	},
})
