export async function imageValid(url: string) {
	const response = await fetch(url, {method: 'HEAD'})
	const contentType = response.headers.get('content-type')
	return response.ok && contentType?.startsWith('image/')
}
