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
			user: Pick<User, 'id' | 'clientId'>
		}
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
		logger.info(JSON.stringify(messages))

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
})
