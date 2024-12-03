import * as cookie from 'cookie'
import {z} from 'zod'

export const CRM_VIEW_COOKIE_KEY = 'crmView'
export const CRM_VIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days
export const ViewSchema = z.enum(['list', 'grid'])

export function getCrmViewCookieValue(request: Request) {
	const rawCookie = request.headers.get('cookie')
	const parsedCookies = rawCookie ? cookie.parse(rawCookie) : {}
	const crmViewCookie =
		parsedCookies[CRM_VIEW_COOKIE_KEY] ?? ViewSchema.Values.list
	const parsedValue = ViewSchema.safeParse(crmViewCookie)
	if (parsedValue.success) {
		return parsedValue.data
	}
	return ViewSchema.Values.list
}
