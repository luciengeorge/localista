import {Queue} from 'quirrel/vercel'
import {InstagramApi} from '~/utils/instagram/api.server'
import {type ConnectionType} from './post_instagram_authentication_queue'

export default Queue(
	'/queues/subscribe-to-instagram-webhooks',
	async ({connection}: {connection: ConnectionType}) => {
		const api = new InstagramApi(connection)
		await api.subscribeToWebhooks([
			'messages',
			'message_reactions',
			'messaging_postbacks',
			'messaging_seen',
		])
	},
)
