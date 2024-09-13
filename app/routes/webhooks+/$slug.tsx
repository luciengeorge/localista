import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form'
import {handleEmailWebhookTask} from '~/tasks/handle_email_webhook_task'
import {handleInstagramWebhookTask} from '~/tasks/handle_instagram_webhook_task'
import {EmailStrategyName} from '~/utils/strategies/google.server'
import {InstagramStrategyName} from '~/utils/strategies/instagram.server'

export const loader = defineLoader(async ({request}) => {
	const searchParams = new URLSearchParams(request.url.split('?')[1])
	const challenge = searchParams.get('hub.challenge')
	return challenge
		? parseInt(challenge, 10)
		: data({status: 'error'}, {status: 400})
})

export const action = defineAction(async ({request, params}) => {
	const slug = params.slug
	const providerName = ProviderNameSchema.safeParse(slug)
	if (!providerName.success) {
		return json({status: 'error'}, {status: 400})
	}

	switch (providerName.data) {
		case InstagramStrategyName:
			handleInstagramWebhookTask.trigger({request})
		case EmailStrategyName:
			const data = await request.json()
			console.log({data})
			handleEmailWebhookTask.trigger({data})
			break
		default:
			return json({status: 'error'}, {status: 400})
	}
	return json({status: 'success'}, {status: 200})
})
