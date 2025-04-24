import {Channel, ReactionType, type Connection, type User} from '@prisma/client'
import {z} from 'zod'
import {INSTAGRAM_PROVIDER_NAME} from '~/components/provider_connection_form'
import {prisma} from '~/utils/data/db.server'
import {type InstagramApi} from './api.server'

export const WebhookTypes = z.enum(['message', 'reaction', 'read', 'postback'])

const MessageSchema = z.object({
	mid: z.string(),
	text: z.string(),
})

const MessageReactionSchema = z.object({
	mid: z.string(),
	action: z.string(),
	reaction: z.string().optional(),
	emoji: z.string().optional(),
})

const MessagingSeenSchema = z.object({
	mid: z.string(),
})

const MessagingPostbackSchema = z.object({
	mid: z.string(),
	title: z.string(),
	payload: z.string(),
})

const BaseValueSchema = z.object({
	sender: z.object({
		id: z.string(),
	}),
	recipient: z.object({
		id: z.string(),
	}),
	timestamp: z.number(),
})

const MessageValueSchema = BaseValueSchema.extend({
	message: MessageSchema,
})

const MessageReactionValueSchema = BaseValueSchema.extend({
	reaction: MessageReactionSchema,
})

const MessagingSeenValueSchema = BaseValueSchema.extend({
	read: MessagingSeenSchema,
})

const MessagingPostbackValueSchema = BaseValueSchema.extend({
	postback: MessagingPostbackSchema,
})

const EntrySchema = z.object({
	id: z.string(),
	time: z.number(),
	messaging: z.array(
		z.union([
			MessageValueSchema,
			MessageReactionValueSchema,
			MessagingSeenValueSchema,
			MessagingPostbackValueSchema,
		]),
	),
})

export const InstagramWebhookSchema = z.object({
	entry: z.array(EntrySchema),
	object: z.literal(INSTAGRAM_PROVIDER_NAME),
})

// export async function captureContact({
// 	instagramApi,
// 	recipientId,
// 	connection,
// }: {
// 	instagramApi: InstagramApi
// 	recipientId: string
// 	connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'> & {
// 		user: Pick<User, 'id' | 'clientId'>
// 	}
// }) {
// 	const recipientInfo = await instagramApi.getUserInfo({
// 		id: recipientId,
// 		fields: ['id', 'username', 'name', 'profile_pic'],
// 	})
// 	if (!recipientInfo?.username) {
// 		return
// 	}
// 	const [firstName, lastName] = recipientInfo.name?.split(' ') || []

// 	return prisma.contact.upsert({
// 		where: {
// 			instagramHandle: recipientInfo.username,
// 		},
// 		create: {
// 			instagramHandle: recipientInfo.username,
// 			...(firstName ? {firstName} : {}),
// 			...(lastName ? {lastName} : {}),
// 			igsid: recipientInfo.id,
// 			clientId: connection.user.clientId,
// 			preferredCommunicationChannel: Channel.INSTAGRAM,
// 		},
// 		update: {
// 			firstName,
// 			lastName,
// 			igsid: recipientInfo.id,
// 		},
// 		select: {
// 			id: true,
// 		},
// 	})
// }

export async function createMessage({
	message,
	contactId,
	connection,
	timestamp,
}: {
	message: z.infer<typeof MessageSchema>
	contactId: string
	connection: Pick<Connection, 'id' | 'providerId' | 'accessToken'> & {
		user: Pick<User, 'id' | 'clientId'>
	}
	timestamp: number
}) {
	return prisma.message.create({
		data: {
			providerId: message.mid,
			body: message.text,
			providerCreatedAt: new Date(timestamp),
			channel: Channel.INSTAGRAM,
			contact: {
				connect: {
					id: contactId,
				},
			},
			user: {
				connect: {
					id: connection.user.id,
				},
			},
		},
	})
}

export async function manageReaction({
	messageId,
	messaging,
}: {
	messageId: string
	messaging: z.infer<typeof MessageReactionValueSchema>
}) {
	if (messaging.reaction.action === ReactionType.react) {
		await prisma.reaction.create({
			data: {
				messageId: messageId,
				action: messaging.reaction.action,
				reaction: messaging.reaction.reaction!,
				emoji: messaging.reaction.emoji!,
				reactorId: messaging.sender.id,
			},
		})
	} else {
		await prisma.reaction
			.delete({
				where: {
					messageId_reactorId: {
						messageId: messageId,
						reactorId: messaging.sender.id,
					},
				},
			})
			.catch(() => {})
	}
}

export async function getMessage({
	instagramApi,
	messageId,
	userId: _userId,
	providerId: _providerId,
	clientId: _clientId,
}: {
	instagramApi: InstagramApi
	messageId: string
	userId: string
	providerId: string
	clientId: string
}) {
	const message = await prisma.message.findUnique({
		where: {
			providerId: messageId,
		},
		select: {id: true, providerId: true},
	})

	if (message) {
		return message
	}
	const newMessage = await instagramApi.getMessageInfo(messageId)

	if (newMessage.to.data.length > 1) {
		return null
	}

	// const recipient =
	// 	newMessage.from.id === providerId && newMessage.to.data[0]
	// 		? newMessage.to.data[0]
	// 		: newMessage.from
	// const contact = await prisma.contact.upsert({
	// 	where: {
	// 		igsid: recipient.id,
	// 	},
	// 	create: {
	// 		igsid: recipient.id,
	// 		instagramHandle: recipient.username,
	// 		clientId,
	// 		preferredCommunicationChannel: Channel.INSTAGRAM,
	// 	},
	// 	update: {
	// 		igsid: recipient.id,
	// 		instagramHandle: recipient.username,
	// 	},
	// 	select: {id: true},
	// })
	// const contactId = contact?.id
	// if (!contactId) {
	// 	return null
	// }

	// await prisma.message.upsert({
	// 	where: {providerId: newMessage.id},
	// 	create: {
	// 		providerId: newMessage.id,
	// 		body: newMessage.message,
	// 		providerCreatedAt: new Date(newMessage.created_time),
	// 		channel: Channel.INSTAGRAM,
	// 		contact: {
	// 			connect: {
	// 				id: contactId,
	// 			},
	// 		},
	// 		user: {
	// 			connect: {
	// 				id: userId,
	// 			},
	// 		},
	// 	},
	// 	update: {
	// 		body: newMessage.message,
	// 		providerCreatedAt: new Date(newMessage.created_time),
	// 		channel: Channel.INSTAGRAM,
	// 		contact: {
	// 			connect: {
	// 				id: contactId,
	// 			},
	// 		},
	// 		user: {
	// 			connect: {
	// 				id: userId,
	// 			},
	// 		},
	// 	},
	// })
	return {providerId: newMessage.id}
}
