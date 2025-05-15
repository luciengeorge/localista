import {task} from '@trigger.dev/sdk/v3'
import {type Connection, type User} from '~/prisma/client'
import {fetchInstagramConversationsTask} from './fetch_instagram_conversations_task'
import {subscribeToInstagramWebhooksTask} from './susbcribe_to_instagram_webhooks_task'

export const postInstagramAuthenticationTask = task({
	id: 'post-instagram-authentication',
	run: async ({
		connection,
	}: {
		connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'> & {
			user: Pick<User, 'id' | 'clientId'>
		}
	}) => {
		subscribeToInstagramWebhooksTask.trigger({connection})
		fetchInstagramConversationsTask.trigger({connection})
	},
})
