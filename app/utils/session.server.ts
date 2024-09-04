import {createCookieSessionStorage} from '@vercel/remix'

export const sessionStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_session',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.SESSION_SECRET],
		secure: process.env.NODE_ENV === 'production',
	},
})
