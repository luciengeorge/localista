import {
	InstagramApi,
	type InstagramMessagesSchema,
} from '@/utils/instagram/api.server'
import {getMessage} from '@/utils/instagram/webhooks.server'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type Connection, type User} from '~/prisma/client'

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
