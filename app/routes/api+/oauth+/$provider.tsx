import {
	Apideck,
	type SessionSettingsAllowActions,
	type UnifiedApiId,
} from '@apideck/node'
import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import { requireUser } from '~/utils/auth.server'

export async function loader({ request, params }: LoaderFunctionArgs) {
	const { user } = await requireUser(request)

	const url = new URL(request.url)

	if (url.searchParams.size) {
		if (url.searchParams.has('returnType')) {
			if (url.searchParams.get('returnType') === 'boolean') {
				const apideck = new Apideck({
					apiKey: process.env.APIDECK_API_KEY,
					appId: process.env.APIDECK_APP_ID,
					consumerId: user.id,
				})
				const { data } = await apideck.vault.connectionsOne({
					unifiedApi: 'crm',
					serviceId: params.provider || '',
				})

				if (data) {
					if (data.state === 'callable') return true
				}

				return false
			}
		}
	}

	return redirect('/settings/integrations')
}

export async function action({ request }: ActionFunctionArgs) {
	const { user, client } = await requireUser(request)
	const apiDeck = new Apideck({
		apiKey: process.env.APIDECK_API_KEY,
		appId: process.env.APIDECK_APP_ID,
		consumerId: user.id,
	})
	const params = {
		session: {
			consumer_metadata: {
				account_name: client.name,
				user_name: user.firstName + ' ' + user.lastName,
				email: user.email,
			},
			settings: {
				unified_apis: ['crm'] as UnifiedApiId[],
				sandbox_mode: process.env.NODE_ENV === 'development',
				isolation_mode: true,
				allow_actions: [
					'disconnect',
					'reauthorize',
				] as SessionSettingsAllowActions[],
			},
		},
	}

	const { data } = await apiDeck.vault.sessionsCreate(params)
	return data
}
