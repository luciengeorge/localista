import {EmailStatus} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type MessageDeliveryErrorWebhookSchema} from '~/utils/email-engine/schemas'

export const handleMessageDeliveryErrorWebhookTask = task({
	id: 'handle-message-delivery-error-webhook',
	run: async ({
		data,
	}: {
		data: z.infer<typeof MessageDeliveryErrorWebhookSchema>
	}) => {
		await prisma.email
			.update({
				where: {
					messageId: data.data.messageId,
				},
				data: {
					status: EmailStatus.DELIVERY_ERROR,
				},
			})
			.catch(() => {})
	},
})
