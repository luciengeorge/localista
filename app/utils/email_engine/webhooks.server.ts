import {data} from 'react-router'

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
