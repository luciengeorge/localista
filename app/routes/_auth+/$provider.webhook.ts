import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form'

export async function loader({params}: LoaderFunctionArgs) {
	const providerName = ProviderNameSchema.parse(params.provider)
	return json({providerName})
}
