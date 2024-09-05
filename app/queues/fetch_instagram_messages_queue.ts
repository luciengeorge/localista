import {Queue} from 'quirrel/vercel'
import {type z} from 'zod'
import {
	InstagramApi,
	type InstagramMessagesSchema,
} from '~/utils/instagram/api.server'
import {getMessage} from '~/utils/instagram/webhook.server'
import {type ConnectionType} from './post_instagram_authentication_queue'

export default Queue(
	'/queues/fetch_instagram_messages',
	async ({
		connection,
		conversationId,
	}: {
		connection: ConnectionType
		conversationId: string
	}) => {
		const api = new InstagramApi(connection)
		const fetchedMessages = new Set<string>()
		const messages: z.infer<typeof InstagramMessagesSchema>['data'] = []
		const response = await api.messages(conversationId)
		messages.push(...response.data)
		let next = response.paging.next
		while (next && !fetchedMessages.has(next)) {
			const response = await api.messages(conversationId, next)
			fetchedMessages.add(next)
			messages.push(...response.data)
			next = response.paging.next
		}
		console.log(JSON.stringify(messages))

		await Promise.all(
			messages.map(async message =>
				getMessage({
					instagramApi: api,
					messageId: message.id,
					providerId: connection.providerId,
					userId: connection.user.id,
					clientId: connection.user.clientId,
				}),
			),
		)
	},
)
