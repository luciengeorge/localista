import {type Connection, type User} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {
	InstagramApi,
	type InstagramMessagesSchema,
} from '~/utils/instagram/api.server'
import {getMessage} from '~/utils/instagram/webhook.server'

export const fetchInstagramMessagesTask = task({
	id: 'fetch-instagram-messages',
	run: async ({
		connection,
		conversationId,
	}: {
		connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'> & {
			user: Pick<User, 'id'>
		}
		conversationId: string
	}) => {
		const api = new InstagramApi(connection)
		let messages: z.infer<typeof InstagramMessagesSchema>['messages']['data'] =
			[]
		const response = await api.conversation(conversationId)
		messages = [...messages, ...response.messages.data]
		let next = response.messages.paging.next
		while (next) {
			const response = await api.conversation(conversationId, next)
			messages = [...messages, ...response.messages.data]
			next = response.messages.paging.next
		}
		logger.info('Fetched all messages', {conversationId})

		await Promise.all(
			messages.map(async message => {
				return getMessage({
					instagramApi: api,
					messageId: message.id,
					providerId: connection.providerId,
					userId: connection.user.id,
				})
			}),
		)
	},
})
