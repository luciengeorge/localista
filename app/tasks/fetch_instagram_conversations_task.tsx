import {type Connection, type User} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {
	InstagramApi,
	type InstagramConversationsSchema,
} from '~/utils/instagram/api.server'
import {fetchInstagramMessagesTask} from './fetch_instagram_messages_task'

export const fetchInstagramConversationsTask = task({
	id: 'fetch-instagram-conversations',
	run: async ({
		connection,
	}: {
		connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'> & {
			user: Pick<User, 'id'>
		}
	}) => {
		const api = new InstagramApi(connection)
		let conversations: z.infer<typeof InstagramConversationsSchema>['data'] = []
		let response = await api.conversations()
		conversations = [...conversations, ...response.data]
		let next = response.paging.next
		while (next) {
			const response = await api.conversations(next)
			conversations = [...conversations, ...response.data]
			next = response.paging.next
		}
		logger.info('Fetched all conversations')

		conversations.forEach(conversation => {
			fetchInstagramMessagesTask.trigger({
				connection,
				conversationId: conversation.id,
			})
		})
	},
})
