export async function stringifyFormData(formData: FormData): Promise<string> {
	const entries: Array<
		[
			string,
			(
				| string
				| {
						__type: 'Blob'
						name: string
						type: string
						size: number
						base64: string
				  }
			),
		]
	> = []

	for (const [key, value] of formData.entries()) {
		if (value instanceof Blob) {
			const arrayBuffer = await value.arrayBuffer()
			const base64 = btoa(
				Array.from(new Uint8Array(arrayBuffer))
					.map(b => String.fromCharCode(b))
					.join(''),
			)

			entries.push([
				key,
				{
					__type: 'Blob',
					name: value.name,
					type: value.type,
					size: value.size,
					base64,
				},
			])
		} else {
			entries.push([key, value])
		}
	}

	return JSON.stringify(entries)
}

export function parseStringifiedFormData(serializedData: string): FormData {
	console.log('serializedData: ', serializedData)
	const parsedEntries = JSON.parse(serializedData)
	console.log('typeof parsedEntries: ', typeof parsedEntries)
	console.log('parsedEntries: ', parsedEntries)
	const formData = new FormData()

	for (const [key, value] of parsedEntries) {
		console.log('key: ', key)
		console.log('value: ', value)
		if (value && value.__type === 'Blob') {
			const blobData = atob(value.base64)
			const byteCharacters = new Uint8Array(blobData.length)
			for (let i = 0; i < blobData.length; i++) {
				byteCharacters[i] = blobData.charCodeAt(i)
			}
			const blob = new Blob([byteCharacters], {type: value.type})
			formData.append(key, blob, value.name)
		} else {
			formData.append(key, value)
		}
	}

	return formData
}

export async function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onloadend = () => {
			const base64String = (reader.result as string).split(',')[1] as string
			resolve(base64String)
		}
		reader.onerror = reject
		reader.readAsDataURL(blob)
	})
}

export function base64ToBlob(base64: string, type: string): Blob {
	const byteCharacters = atob(base64)
	const byteArrays = []

	for (let offset = 0; offset < byteCharacters.length; offset += 512) {
		const slice = byteCharacters.slice(offset, offset + 512)

		const byteNumbers = new Array(slice.length)
		for (let i = 0; i < slice.length; i++) {
			byteNumbers[i] = slice.charCodeAt(i)
		}

		const byteArray = new Uint8Array(byteNumbers)
		byteArrays.push(byteArray)
	}

	return new Blob(byteArrays, {type})
}

export function addProtocolToLink(link: string) {
	if (link) {
		const externalLink =
			link.startsWith('https://') || link.startsWith('http://')
		if (externalLink) {
			return link
		} else {
			return `https://${link}`
		}
	} else {
		return ''
	}
}

export function removeProtocolFromLink(url: string) {
	return url.replace(/^((http|https):\/\/)?(www\.)?/, '')
}

export function isValidUrl(locationString: string | null): boolean {
	if (!locationString) return false

	try {
		new URL(locationString)
		return true
	} catch (error) {
		return false
	}
}

export function createPageLink(
	searchParams: URLSearchParams,
	options: Record<string, string | undefined>,
) {
	const params = new URLSearchParams(searchParams)
	Object.entries(options).forEach(([key, value]) => {
		if (value) {
			params.set(key, value)
		}
	})
	return `?${params.toString()}`
}

export function getReferrerRoute(request: Request) {
	const referrer =
		request.headers.get('referer') ??
		request.headers.get('referrer') ??
		request.referrer
	const domain = getDomainUrl(request)
	if (referrer?.startsWith(domain)) {
		return referrer.slice(domain.length)
	} else {
		return '/'
	}
}

export function mergeHeaders(
	...headers: Array<ResponseInit['headers'] | null | undefined>
) {
	const merged = new Headers()
	for (const header of headers) {
		if (!header) continue
		for (const [key, value] of new Headers(header).entries()) {
			merged.set(key, value)
		}
	}
	return merged
}

export function mergeSearchParams(
	searchParams: URLSearchParams,
	params: Record<string, string | null>,
) {
	const newParams = new URLSearchParams(searchParams.toString())
	for (const [key, value] of Object.entries(params)) {
		if (value === null) newParams.delete(key)
		else newParams.set(key, value)
	}
	return newParams
}

export function combineHeaders(
	...headers: Array<ResponseInit['headers'] | null>
) {
	const combined = new Headers()
	for (const header of headers) {
		if (!header) continue
		for (const [key, value] of new Headers(header).entries()) {
			combined.append(key, value)
		}
	}
	return combined
}

export function combineResponseInits(
	...responseInits: Array<ResponseInit | undefined>
) {
	let combined: ResponseInit = {}
	for (const responseInit of responseInits) {
		combined = {
			...responseInit,
			headers: combineHeaders(combined.headers, responseInit?.headers),
		}
	}
	return combined
}

export function getDomainUrl(request: Request) {
	const host =
		request.headers.get('X-Forwarded-Host') ?? request.headers.get('host')
	if (!host) {
		throw new Error('Could not determine domain URL.')
	}
	const protocol = host.includes('localhost') ? 'http' : 'https'
	return `${protocol}://${host}`
}
