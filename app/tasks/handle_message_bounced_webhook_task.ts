import {type MessageBouncedWebhookSchema} from '@/utils/communication/email-engine/schemas'
import {prisma} from '@/utils/data/db.server'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {EmailStatus} from '~/prisma/client'

export const handleMessageBouncedWebhookTask = task({
	id: 'handle-message-bounced-webhook',
	run: async ({data}: {data: z.infer<typeof MessageBouncedWebhookSchema>}) => {
		await prisma.email
			.update({
				where: {
					messageId: data.data.messageId,
				},
				data: {
					status: EmailStatus.BOUNCED,
				},
			})
			.catch(() => {})
	},
})
