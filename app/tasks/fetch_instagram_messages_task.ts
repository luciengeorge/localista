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
		const fetchedMessages = new Set<string>()
		const messages: z.infer<
			typeof InstagramMessagesSchema
		>['messages']['data'] = []
		const response = await api.conversation(conversationId)
		messages.push(...response.messages.data)
		let next = response.messages.paging.next
		while (next && !fetchedMessages.has(next)) {
			const response = await api.conversation(conversationId, next)
			fetchedMessages.add(next)
			console.log({response})
			logger.info('fetchInstagramMessagesTask', {response})
			messages.push(...response.messages.data)
			next = response.messages.paging.next
		}

		await Promise.all(
			messages.map(async message =>
				getMessage({
					instagramApi: api,
					messageId: message.id,
					providerId: connection.providerId,
					userId: connection.user.id,
				}),
			),
		)
	},
})
