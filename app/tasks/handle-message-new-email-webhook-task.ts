import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type NewMessageWebhookSchema} from '~/utils/communication/email-engine/schemas'
import {prisma} from '~/utils/data/db.server'
import {saveEmailToDbTask} from './save-email-to-db-task'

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
		})
	},
})
