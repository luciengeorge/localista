import {createCookieSessionStorage} from '@remix-run/node'

export const RSVP_KEY = 'rsvp'
export const rsvpStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_rsvp',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.RSVP_SECRET],
		secure: process.env.NODE_ENV === 'production',
		domain: process.env.NODE_ENV === 'production' ? 'localista.ai' : undefined,
	},
})
