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
		const conversations: z.infer<typeof InstagramConversationsSchema>['data'] =
			[]
		const fetchedConversations = new Set<string>()
		let response = await api.conversations()
		conversations.push(...response.data)
		let next = response.paging.next

		while (next && !fetchedConversations.has(next)) {
			const nextResponse = await api.conversations(next)
			fetchedConversations.add(next)
			conversations.push(...nextResponse.data)
			next = nextResponse.paging.next
		}
		logger.info(`fetchInstagramConversationsTask ${conversations.length}`)
		if (conversations.length === 0) return

		fetchInstagramMessagesTask.batchTrigger(
			conversations.slice(0, 1).map(conversation => ({
				payload: {
					connection,
					conversationId: conversation.id,
				},
			})),
		)
	},
})
