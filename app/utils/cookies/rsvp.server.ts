import { createCookieSessionStorage } from 'react-router';

export const rsvpKey = 'rsvp'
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
