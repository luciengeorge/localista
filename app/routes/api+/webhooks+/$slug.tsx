import {
	APOLLO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	FRAMER_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	INSTAGRAM_PROVIDER_NAME,
	STRIPE_CONNECT_PROVIDER_NAME,
	STRIPE_PROVIDER_NAME,
} from '@/components/provider-connection-form'
import {handleEmailWebhookTask} from '@/tasks/handle-email-webhook-task'
import {handleHubspotWebhookTask} from '@/tasks/handle-hubspot-webhook-task'
import {handleStripeWebhookTask} from '@/tasks/handle-stripe-webhook-task'
import {handleFramerSubmissionTask} from '@/tasks/handle_framer_submission_task'
import {handleInstagramWebhookTask} from '@/tasks/handle_instagram_webhook_task'
import {
	verifyEmailSignature,
	verifyHubspotSignature,
	verifyInstagramSignature,
} from '@/utils/providers/signatures.server'
import {verifyStripeSignature} from '@/utils/stripe/webhooks.server'
import type {Route} from './+types/$slug'

export async function loader({request}: Route.LoaderArgs) {
	const searchParams = new URLSearchParams(request.url.split('?')[1])
	const challenge = searchParams.get('hub.challenge')

	return challenge
		? parseInt(challenge, 10)
		: Response.json({status: 'error'} as const, {status: 400})
}

export async function action({request, params}: Route.ActionArgs) {
	const slug = params.slug

	switch (slug) {
		case INSTAGRAM_PROVIDER_NAME: {
			const {payload, headers} = await verifyInstagramSignature(request)
			void handleInstagramWebhookTask.trigger({
				cookieHeader: headers.get('cookie'),
				data: payload,
			})
			break
		}
		case EMAIL_PROVIDER_NAME: {
			const body = await request.json()
			await verifyEmailSignature(request)
			void handleEmailWebhookTask.trigger({data: body})
			break
		}
		case FRAMER_PROVIDER_NAME: {
			const body = await request.json()
			const eventId = body.eventId
			if (!eventId) {
				throw Response.json(
					{status: 'error', error: 'Event ID missing'} as const,
					{
						status: 400,
					},
				)
			}
			await handleFramerSubmissionTask.trigger({data: body})
			break
		}
		case HUBSPOT_PROVIDER_NAME: {
			const {body} = await verifyHubspotSignature(request)

			void handleHubspotWebhookTask.trigger({data: body})
			break
		}
		case STRIPE_PROVIDER_NAME: {
			const event = await verifyStripeSignature(
				request,
				process.env.STRIPE_WEBHOOK_SIGNING_SECRET,
			)
			void handleStripeWebhookTask.trigger({event})
			break
		}
		case STRIPE_CONNECT_PROVIDER_NAME: {
			const event = await verifyStripeSignature(
				request,
				process.env.STRIPE_CONNECT_WEBHOOK_SIGNING_SECRET,
			)
			void handleStripeWebhookTask.trigger({event})
			break
		}
		case APOLLO_PROVIDER_NAME: {
			break
		}
		default:
			return Response.json({status: 'error'} as const, {status: 400})
	}
	return Response.json({status: 'success'} as const, {status: 200})
}
