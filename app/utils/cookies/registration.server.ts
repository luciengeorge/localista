import {createCookieSessionStorage} from '@remix-run/node'

export const REGISTRATION_KEY = 'registration'
export const registrationStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_registration',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.REGISTRATION_SECRET],
		secure: process.env.NODE_ENV === 'production',
		domain: process.env.NODE_ENV === 'production' ? '.localista.ai' : undefined,
	},
})
