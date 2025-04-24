export async function fetchWithRetry(
	url: string,
	options?: RequestInit,
	maxRetries = 3,
	delayMs = 1000,
) {
	let retries = 0

	// eslint-disable-next-line no-constant-condition
	while (true) {
		try {
			const response = await fetch(url, options)

			if (response.status === 429 && retries < maxRetries) {
				const retryAfter = response.headers.get('Retry-After')
				const waitTime = retryAfter ? parseInt(retryAfter, 10) * 1000 : delayMs

				retries++
				console.log(
					`Rate limited, retry ${retries}/${maxRetries} after ${waitTime}ms`,
				)
				await new Promise(resolve => setTimeout(resolve, waitTime))
				continue
			}

			return response
		} catch (error) {
			if (retries >= maxRetries)
				throw new Error('Max retries reached: ' + String(error))

			retries++
			console.log(
				`Request failed, retry ${retries}/${maxRetries} after ${delayMs}ms`,
			)
			await new Promise(resolve => setTimeout(resolve, delayMs))
		}
	}
}
