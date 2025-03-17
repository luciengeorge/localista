import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const connectionState = await oauthConnectionState(client.id)

	if (connectionState.status === 'error') {
		return data(connectionState, {status: connectionState.code})
	}

	return connectionState
}
