import {task} from '@trigger.dev/sdk/v3'
import {INSTAGRAM_PROVIDER_NAME} from '~/components/provider_connection_form'
import {connectionSessionStorage} from '~/utils/cookies/connections.server'
import {prisma} from '~/utils/db.server'
import {InstagramApi} from '~/utils/instagram/api.server'
import {
	getMessage,
	InstagramWebhookSchema,
	manageReaction,
	WebhookTypes,
} from '~/utils/instagram/webhook.server'

export const handleInstagramWebhookTask = task({
	id: 'handle-instagram-webhook',
	run: async ({request}: {request: Request}) => {
		const body = await request.json()
		const connectionSession = await connectionSessionStorage.getSession(
			request.headers.get('cookie'),
		)
		const payload = InstagramWebhookSchema.safeParse(body)
		if (!payload.success) {
			return
		}

		for (const entry of payload.data.entry) {
			const providerId = entry.id
			const connection = await prisma.connection.findUnique({
				where: {
					providerName_providerId: {
						providerName: INSTAGRAM_PROVIDER_NAME,
						providerId,
					},
				},
				select: {
					id: true,
					accessToken: true,
					providerId: true,
					user: {
						select: {
							id: true,
							clientId: true,
						},
					},
				},
			})
			if (connection) {
				const instagramApi = new InstagramApi(connection, connectionSession)
				for (const messaging of entry.messaging) {
					// const recipientId =
					// 	providerId === messaging.sender.id
					// 		? messaging.recipient.id
					// 		: messaging.sender.id
					// const contact = await captureContact({
					// 	instagramApi,
					// 	recipientId,
					// 	connection,
					// })
					if (WebhookTypes.Enum.message in messaging) {
						// if (contact) {
						// 	const message = messaging.message
						// 	await createMessage({
						// 		message,
						// 		contactId: contact.id,
						// 		connection,
						// 		timestamp: messaging.timestamp,
						// 	})
						// }
					} else if (WebhookTypes.Enum.reaction in messaging) {
						const message = await getMessage({
							messageId: messaging.reaction.mid,
							providerId: connection.providerId,
							userId: connection.user.id,
							instagramApi,
							clientId: connection.user.clientId,
						})
						if (message) {
							await manageReaction({messageId: message.providerId, messaging})
						}
					} else if (WebhookTypes.Enum.read in messaging) {
						const message = await getMessage({
							messageId: messaging.read.mid,
							providerId: connection.providerId,
							userId: connection.user.id,
							instagramApi,
							clientId: connection.user.clientId,
						})
						if (message) {
							await prisma.message.update({
								where: {
									providerId: message.providerId,
								},
								data: {
									readAt: new Date(messaging.timestamp),
								},
							})
						}
					} else if (WebhookTypes.Enum.postback in messaging) {
						// TODO: Implement postback handling
					}
				}
			}
		}
	},
})
