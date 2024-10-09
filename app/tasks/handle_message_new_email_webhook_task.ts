import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type NewMessageWebhookSchema} from '~/utils/email_engine.server'
import {saveEmailToDbTask} from './save_email_to_db_task'

export const handleMessageNewEmailWebhookTask = task({
	id: 'handle-new-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof NewMessageWebhookSchema>}) => {
		const inReplyTo = data.data.inReplyTo
		if (!inReplyTo) return

		const existingMessage = await prisma.email.findFirst({
			where: {
				messageId: inReplyTo,
			},
			select: {
				id: true,
			},
		})
		if (!existingMessage) return

		const emailAccount = await prisma.emailAccount.findUnique({
			where: {accountId: data.account},
			select: {id: true, userId: true},
		})
		if (!emailAccount) return

		void saveEmailToDbTask.trigger({
			messageId: data.data.messageId,
			accountId: data.account,
			userId: emailAccount.userId,
		})
	},
})
