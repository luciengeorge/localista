import {Queue} from 'quirrel/vercel'
import {type z} from 'zod'
import {
	InstagramApi,
	type InstagramConversationsSchema,
} from '~/utils/instagram/api.server'
import fetchInstagramMessagesQueue from './fetch_instagram_messages_queue'
import {type ConnectionType} from './post_instagram_authentication_queue'

export default Queue(
	'/queues/fetch_instagram_conversations',
	async ({connection}: {connection: ConnectionType}) => {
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
		if (conversations.length === 0) return

		fetchInstagramMessagesQueue.enqueueMany(
			conversations.map(conversation => ({
				payload: {
					connection,
					conversationId: conversation.id,
				},
			})),
		)
	},
)
