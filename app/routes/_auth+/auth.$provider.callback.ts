import { type LoaderFunctionArgs } from '@remix-run/node'
import {
	CUSTOMER_IO_PROVIDER_NAME,
	EMAIL_PROVIDER_NAME,
	HUBSPOT_PROVIDER_NAME,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
	providerLabels,
} from '~/components/provider_connection_form.tsx'
import { requireUser } from '~/utils/auth.server.ts'
import { handleConnectionsCallback } from '~/utils/providers/callbacks.server'
import { handleEmailCallback } from '~/utils/providers/callbacks/email.server'

export async function loader({ request, params }: LoaderFunctionArgs) {
	const {
		user,
		client: { id: clientId },
	} = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const label = providerLabels[providerName]
	switch (providerName) {
		case EMAIL_PROVIDER_NAME:
			return await handleEmailCallback({ request, user, clientId })
		case CUSTOMER_IO_PROVIDER_NAME:
			break
		case SALESFORCE_PROVIDER_NAME:
			break;
		case HUBSPOT_PROVIDER_NAME:
			break;
		default:
			return await handleConnectionsCallback({
				request,
				providerName,
				label,
				user,
			})
	}
}
