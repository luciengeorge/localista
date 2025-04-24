import {createHmac, timingSafeEqual} from 'crypto'
import {data} from 'react-router'

export async function verifyInstagramSignature(request: Request) {
	const headers = request.headers
	const signatureHeader = headers.get('X-Hub-Signature-256')
	if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
		throw data({status: 'error', error: 'Invalid request.'} as const, {
			status: 400,
		})
	} else {
		const signature = signatureHeader.split('=')[1]
		const payload = await request.text()
		const hmac = createHmac('sha256', process.env.INSTAGRAM_APP_SECRET)
		hmac.update(payload, 'utf-8')
		const digest = hmac.digest('hex')
		if (!timingSafeEqual(Buffer.from(signature ?? ''), Buffer.from(digest))) {
			throw data({status: 'error', error: 'Invalid request.'} as const, {
				status: 400,
			})
		}
		try {
			return {payload: JSON.parse(payload), headers}
		} catch {
			throw data({status: 'error', error: 'Invalid request.'} as const, {
				status: 400,
			})
		}
	}
}

export async function verifyEmailSignature(request: Request) {
	const headers = request.headers
	const signatureHeader = headers.get('X-Localista-Auth')
	if (!signatureHeader) {
		throw data({status: 'error', error: 'Invalid request.'} as const, {
			status: 400,
		})
	}

	if (signatureHeader !== process.env.EMAIL_ENGINE_WEBHOOK_SECRET) {
		throw data({status: 'error', error: 'Invalid request.'} as const, {
			status: 400,
		})
	}
}

export async function verifyHubspotSignature(request: Request) {
	const headers = request.headers
	const signatureHeader = headers.get('x-hubspot-signature-v3')
	const timestampHeader = headers.get('x-hubspot-request-timestamp')

	if (!signatureHeader || !timestampHeader) {
		throw data({status: 'error', error: 'Missing required headers'} as const, {
			status: 400,
		})
	}

	const timestamp = parseInt(timestampHeader, 10)
	const MAX_ALLOWED_TIMESTAMP = 300000 // 5 minutes in milliseconds
	const currentTime = Date.now()

	if (currentTime - timestamp > MAX_ALLOWED_TIMESTAMP) {
		throw data({status: 'error', error: 'Request timestamp expired'} as const, {
			status: 400,
		})
	}

	const url = new URL(request.url)
	const uri = `https://${url.hostname}${url.pathname}`
	const body = await request.json()
	const rawString = `${request.method}${uri}${JSON.stringify(body)}${timestamp}`

	const hashedString = createHmac('sha256', process.env.HUBSPOT_CLIENT_SECRET)
		.update(rawString)
		.digest('base64')

	if (
		!timingSafeEqual(Buffer.from(hashedString), Buffer.from(signatureHeader))
	) {
		throw data({status: 'error', error: 'Invalid signature'} as const, {
			status: 400,
		})
	}

	return {body, headers}
}
