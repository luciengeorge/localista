import {Channel} from '@prisma/client'
import {unstable_data as data} from '@remix-run/node'
import {z} from 'zod'
import {prisma} from '../db.server'

const MessageSchema = z.object({
	mid: z.string(),
	text: z.string(),
})

const MessageReactionSchema = z.object({
	mid: z.string(),
	action: z.string(),
	reaction: z.string(),
	emoji: z.string(),
})

const MessagingSeenSchema = z.object({
	mid: z.string(),
})

const BaseValueSchema = z.object({
	sender: z.object({
		id: z.string(),
	}),
	recipient: z.object({
		id: z.string(),
	}),
	timestamp: z.string().or(z.number()),
})

const MessageValueSchema = BaseValueSchema.extend({
	message: MessageSchema,
})

const MessageChangesSchema = z.object({
	field: z.literal('messages'),
	value: MessageValueSchema,
})

const MessageReactionValueSchema = BaseValueSchema.extend({
	reaction: MessageReactionSchema,
})

const MessageReactionChangesSchema = z.object({
	field: z.literal('message_reactions'),
	value: MessageReactionValueSchema,
})

const MessagingSeenValueSchema = BaseValueSchema.extend({
	read: MessagingSeenSchema,
})

const MessagingSeenChangesSchema = z.object({
	field: z.literal('messaging_seen'),
	value: MessagingSeenValueSchema,
})

const EntrySchema = z.object({
	id: z.string(),
	time: z.number(),
	changes: z.array(
		z.union([
			MessageChangesSchema,
			MessageReactionChangesSchema,
			MessagingSeenChangesSchema,
		]),
	),
})

const InstagramWebhookSchema = z.object({
	entry: z.array(EntrySchema),
	object: z.literal('instagram'),
})

export async function handleInstagramWebhook(request: Request) {
	const body = await request.json()
	const payload = InstagramWebhookSchema.safeParse(body)
	if (!payload.success) {
		return data({status: 'error'}, {status: 400})
	}

	payload.data.entry.forEach(entry => {
		const providerId = entry.id
		entry.changes.forEach(async change => {
			switch (change.field) {
				case 'messages': {
					await prisma.message.create({
						data: {
							providerId: change.value.message.mid,
							body: change.value.message.text,
							channel: Channel.INSTAGRAM,
							contact: {
								connect: {
									igsid: change.value.sender.id,
								},
							},
							connection: {
								connect: {
									providerName_providerId: {
										providerId,
										providerName: 'instagram',
									},
								},
							},
						},
					})
					break
				}
				case 'message_reactions': {
					// handle reaction
					break
				}
				case 'messaging_seen': {
					// handle seen
					break
				}
			}
		})
	})

	return {payload: payload.data}
}
