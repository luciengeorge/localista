import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
} from '@remix-run/node'
import {
	EMAIL_PROVIDER_NAME,
	INSTAGRAM_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {handleEmailWebhookTask} from '~/tasks/handle_email_webhook_task'
import {handleInstagramWebhookTask} from '~/tasks/handle_instagram_webhook_task'

export const loader = defineLoader(async ({request}) => {
	const searchParams = new URLSearchParams(request.url.split('?')[1])
	const challenge = searchParams.get('hub.challenge')
	return challenge
		? parseInt(challenge, 10)
		: data({status: 'error'}, {status: 400})
})

export const action = defineAction(async ({request, params}) => {
	const slug = params.slug

	switch (slug) {
		case INSTAGRAM_PROVIDER_NAME:
			handleInstagramWebhookTask.trigger({request})
			break
		case EMAIL_PROVIDER_NAME:
			const data = await request.json()
			handleEmailWebhookTask.trigger({data})
			break
		default:
			return json({status: 'error'}, {status: 400})
	}
	return json({status: 'success'}, {status: 200})
})
