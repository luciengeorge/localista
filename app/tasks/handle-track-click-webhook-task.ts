import {EmailStatus} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type TrackClickWebhookSchema} from '~/utils/email-engine/schemas'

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
