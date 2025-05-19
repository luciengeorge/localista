import {type TrackClickWebhookSchema} from '@/utils/communication/email-engine/schemas'
import {prisma} from '@/utils/data/db.server'
import {EmailStatus} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'

export const handleTrackClickWebhookTask = task({
	id: 'handle-track-click-webhook',
	run: async ({data}: {data: z.infer<typeof TrackClickWebhookSchema>}) => {
		await prisma.email
			.update({
				where: {
					messageId: data.data.messageId,
					emailAccountId: data.account,
				},
				data: {
					status: EmailStatus.CLICKED,
				},
			})
			.catch(() => {})
	},
})
