import * as cookie from 'cookie'
import {SIDEBAR_COOKIE_NAME} from '~/components/ui/sidebar'

export function getNavbarCookieValue(request: Request) {
	const rawCookie = request.headers.get('cookie')
	const parsedCookies = rawCookie ? cookie.parse(rawCookie) : {}
	const navbarCookie = parsedCookies[SIDEBAR_COOKIE_NAME]
		? parsedCookies[SIDEBAR_COOKIE_NAME] === 'true'
		: true
	return navbarCookie
}
