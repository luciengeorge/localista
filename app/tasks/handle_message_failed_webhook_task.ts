import {EmailStatus} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type MessageFailedWebhookSchema} from '~/utils/email-engine/schemas'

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
