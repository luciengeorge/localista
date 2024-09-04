import {unstable_data as data} from '@remix-run/react'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
} from '@vercel/remix'
import {ProviderNameSchema} from '~/components/provider_connection_form'
import {handleInstagramWebhook} from '~/utils/instagram/webhook.server'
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
		return data({status: 'error'}, {status: 400})
	}

	switch (providerName.data) {
		case InstagramStrategyName:
			return await handleInstagramWebhook(request)
		default:
			return data({status: 'error'}, {status: 400})
	}
})
