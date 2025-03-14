import {EmailStatus} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type MessageFailedWebhookSchema} from '~/utils/communication/email-engine/schemas'
import {prisma} from '~/utils/data/db.server'

export const handleMessageFailedWebhookTask = task({
	id: 'handle-message-failed-webhook',
	run: async ({data}: {data: z.infer<typeof MessageFailedWebhookSchema>}) => {
		await prisma.email
			.update({
				where: {
					messageId: data.data.messageId,
				},
				data: {
					status: EmailStatus.FAILED,
				},
			})
			.catch(() => {})
	},
})
