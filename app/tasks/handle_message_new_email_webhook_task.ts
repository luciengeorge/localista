import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {
	getEmailInfo,
	type NewMessageWebhookSchema,
} from '~/utils/email_engine.server'

export const handleMessageNewEmailWebhookTask = task({
	id: 'handle-new-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof NewMessageWebhookSchema>}) => {
		console.log('============DATA===========')
		console.log(JSON.stringify(data))
		console.log('============DATAEND===========')
		const inReplyTo = data.data.inReplyTo
		if (!inReplyTo) return

		const existingMessage = await prisma.email.findFirst({
			where: {
				messageId: inReplyTo,
			},
			select: {
				id: true,
				emailAccountId: true,
			},
		})
		if (!existingMessage) return

		const newMessage = await getEmailInfo({
			accountId: existingMessage.emailAccountId,
			messageId: inReplyTo,
		})
	},
})
