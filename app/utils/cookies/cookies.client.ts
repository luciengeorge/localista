type CookieOptions = {
	maxAge?: number // in seconds
	expires?: Date // exact date
	path?: string
}

export function createCookie(
	name: string,
	value: string,
	options: CookieOptions = {path: '/', maxAge: 60 * 60 * 24 * 7},
): void {
	let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; secure; samesite=strict`

	cookie += `; path=${options.path || '/'}`

	if (options.maxAge) {
		cookie += `; max-age=${options.maxAge}`
	} else if (options.expires) {
		cookie += `; expires=${options.expires.toUTCString()}`
	}

	document.cookie = cookie
}

export function deleteCookie(name: string): void {
	document.cookie = `${encodeURIComponent(name)}=; max-age=0; path=/`
}
