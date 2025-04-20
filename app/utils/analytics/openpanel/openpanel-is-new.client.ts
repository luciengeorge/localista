const PAGE_VISITS_KEY_PREFIX = 'visited_path_'

function getCookie(key: string): string | null {
	const match = document.cookie.match(new RegExp(`(^| )${key}=([^;]+)`))
	return match ? match[2] : null
}

function setCookie(key: string, value: string) {
	const expiryDate = new Date()
	expiryDate.setTime(expiryDate.getTime() + 365 * 24 * 60 * 60 * 1000) // ? + 1 year
	document.cookie = `${key}=${value}; expires=${expiryDate.toUTCString()}; path=/`
}

export function isNewToPage(
	pathname: string = window.location.pathname,
): boolean {
	const key = `${PAGE_VISITS_KEY_PREFIX}${pathname}`
	console.log({localStorage: localStorage.getItem(key), cookie: getCookie(key)})
	const visited = localStorage.getItem(key) === '1' || getCookie(key) === '1'
	return !visited
}

export function markPageVisit(pathname: string = window.location.pathname) {
	const key = `${PAGE_VISITS_KEY_PREFIX}${pathname}`
	localStorage.setItem(key, '1')
	setCookie(key, '1')
}
