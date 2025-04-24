import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import type {Route} from './+types/connection'

export async function loader({request}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const connectionState = await oauthConnectionState(client.id)

	if (connectionState.status === 'error') {
		return data(connectionState, {status: connectionState.code})
	}

	return data(connectionState)
}
