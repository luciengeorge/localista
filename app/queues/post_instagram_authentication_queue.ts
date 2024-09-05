import {type Connection, type User} from '@prisma/client'
import {Queue} from 'quirrel/vercel'
import fetchInstagramConversationsQueue from './fetch_instagram_conversations_queue'
import subscribeToInstagramWebhooksQueue from './susbcribe_to_instagram_webhooks_queue'

export type ConnectionType = Pick<
	Connection,
	'id' | 'providerId' | 'accessToken'
> & {
	user: Pick<User, 'id' | 'clientId'>
}

export default Queue(
	'/queues/post_instagram_authentication',
	async ({connection}: {connection: ConnectionType}) => {
		subscribeToInstagramWebhooksQueue.enqueue({connection})
		fetchInstagramConversationsQueue.enqueue({connection})
	},
)
