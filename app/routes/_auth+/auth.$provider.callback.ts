import {type LoaderFunctionArgs} from '@remix-run/node'
import {
	EMAIL_PROVIDER_NAME,
	ProviderNameSchema,
	providerLabels,
} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {handleConnectionsCallback} from '~/utils/providers/callbacks.server'
import {handleEmailCallback} from '~/utils/providers/callbacks/email.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user} = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const label = providerLabels[providerName]
	switch (providerName) {
		case EMAIL_PROVIDER_NAME:
			return await handleEmailCallback({request, user})
		default:
			return await handleConnectionsCallback({
				request,
				providerName,
				label,
				user,
			})
	}
}
