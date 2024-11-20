import {createCookieSessionStorage} from '@remix-run/node'

export const CRM_COOKIE_KEY = 'columns'
export const CONTACTS_COOKIE_KEY = 'contactIds'
export const CRM_EXPIRATION_TIME = 1000 * 60 * 60 * 24 * 365 // 365 days
export const getCrmExpirationDate = () =>
	new Date(Date.now() + CRM_EXPIRATION_TIME)

export const crmStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_crm',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.CRM_SECRET],
		secure: process.env.NODE_ENV === 'production',
	},
})
