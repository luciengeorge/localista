import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {createHmac, timingSafeEqual} from 'crypto'
import {
	EMAIL_PROVIDER_NAME,
	FRAMER_PROVIDER_NAME,
	INSTAGRAM_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {handleEmailWebhookTask} from '~/tasks/handle_email_webhook_task'
import {handleFramerSubmissionTask} from '~/tasks/handle_framer_submission_task'
import {handleInstagramWebhookTask} from '~/tasks/handle_instagram_webhook_task'

async function verifyInstagramSignature(request: Request) {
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
		if (!timingSafeEqual(Buffer.from(signature), Buffer.from(digest))) {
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

async function verifyEmailSignature(request: Request) {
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

export async function loader({request}: LoaderFunctionArgs) {
	const searchParams = new URLSearchParams(request.url.split('?')[1])
	const challenge = searchParams.get('hub.challenge')

	return challenge
		? parseInt(challenge, 10)
		: data({status: 'error'} as const, {status: 400})
}

export async function action({request, params}: ActionFunctionArgs) {
	const slug = params.slug

	switch (slug) {
		case INSTAGRAM_PROVIDER_NAME:
			const {payload, headers} = await verifyInstagramSignature(request)
			void handleInstagramWebhookTask.trigger({
				cookieHeader: headers.get('cookie'),
				data: payload,
			})
			break
		case EMAIL_PROVIDER_NAME:
			const body = await request.json()
			await verifyEmailSignature(request)
			void handleEmailWebhookTask.trigger({data: body})
			break
		case FRAMER_PROVIDER_NAME:
			const json = await request.json()
			const eventId = json.eventId
			if (!eventId) {
				throw data({status: 'error', error: 'Event ID missing'} as const, {
					status: 400,
				})
			}
			await handleFramerSubmissionTask.trigger({data: json})
			return data({status: 'success'} as const, {status: 200})
		default:
			return data({status: 'error'} as const, {status: 400})
	}
	return data({status: 'success'} as const, {status: 200})
}
