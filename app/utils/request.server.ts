export function getSearchParams(request: Request) {
	const referrer = request.headers.get('referer')

	if (!referrer) {
		throw new Error('No referrer found for seach params')
	}

	const url = new URL(referrer)
	const searchParams = url.searchParams
	return Object.fromEntries(searchParams.entries())
}
