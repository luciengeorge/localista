import {type Connection} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {InstagramApi} from '~/utils/instagram/api.server'

export const subscribeToInstagramWebhooksTask = task({
	id: 'subscribe-to-instagram-webhooks',
	run: async ({
		connection,
	}: {
		connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'>
	}) => {
		const api = new InstagramApi(connection)
		const response = await api.subscribeToWebhooks([
			'messages',
			'message_reactions',
			'messaging_postbacks',
			'messaging_seen',
		])
		logger.info('Subscribed to Instagram webhooks', {response})
	},
})
