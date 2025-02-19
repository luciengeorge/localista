import {createCookieSessionStorage} from '@remix-run/node'

export const sessionStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_session',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.SESSION_SECRET],
		secure: process.env.NODE_ENV === 'production',
		domain: process.env.NODE_ENV === 'production' ? '.localista.ai' : undefined,
	},
})
