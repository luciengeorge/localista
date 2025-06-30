import {
	EMAIL_PROVIDER_NAME,
	ProviderNameSchema,
	STRIPE_PROVIDER_NAME,
	providerLabels,
} from '@/components/provider-connection-form'
import {requireUser} from '@/utils/auth/auth.server'
import {handleConnectionsCallback} from '@/utils/providers/callbacks.server'
import {handleEmailCallback} from '@/utils/providers/callbacks/email.server'
import type {Route} from './+types/auth.$provider.callback'

export async function loader({request, params}: Route.LoaderArgs) {
	const {
		user,
		client: {id: clientId},
	} = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const label = providerLabels[providerName]
	switch (providerName) {
		case EMAIL_PROVIDER_NAME:
			return await handleEmailCallback({request, user, clientId})
		case STRIPE_PROVIDER_NAME:
			break
		default:
			return await handleConnectionsCallback({
				request,
				providerName,
				label,
				user,
				clientId,
			})
	}
}
