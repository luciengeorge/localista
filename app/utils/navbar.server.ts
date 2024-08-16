import {createCookieSessionStorage} from '@remix-run/node'

export const navCookieKey = 'nav'
export const CRM_EXPIRATION_TIME = 1000 * 60 * 60 * 24 * 365 // 365 days
export const getCrmExpirationDate = () =>
	new Date(Date.now() + CRM_EXPIRATION_TIME)

export const navbarStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_navbar',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.NAVBAR_SECRET],
		secure: process.env.NODE_ENV === 'production',
	},
})
