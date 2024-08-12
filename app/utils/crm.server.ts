import {createCookieSessionStorage} from '@remix-run/node'

export const crmCookieKey = 'columns'
export const contactsCookieKey = 'contactIds'
export const pathKey = 'path'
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

export const contactsStorage = createCookieSessionStorage({
	cookie: {
		name: 'lo_contacts',
		sameSite: 'lax',
		path: '/',
		httpOnly: true,
		secrets: [process.env.CONTACTS_SECRET],
		secure: process.env.NODE_ENV === 'production',
	},
})
