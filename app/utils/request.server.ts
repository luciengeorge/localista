export function getReferrerUrl(request: Request) {
	const referer = request.headers.get('Referer')

	if (!referer) {
		throw new Error('No referrer found')
	}

	const url = new URL(referer)
	const pathName = url.pathname
	const searchParams = url.searchParams
	return {
		url: `${pathName}?${searchParams.toString()}`,
		pathName,
		searchParams,
	}
}
