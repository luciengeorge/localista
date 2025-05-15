import {type TrackOpenWebhookSchema} from '@/utils/communication/email-engine/schemas'
import {prisma} from '@/utils/data/db.server'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {EmailStatus} from '~/prisma/client'

export const handleTrackOpenEmailWebhookTask = task({
	id: 'handle-track-open-email-webhook',
	run: async ({data}: {data: z.infer<typeof TrackOpenWebhookSchema>}) => {
		const accountId = data.account
		const emailId = data.data.messageId
		await prisma.email
			.update({
				where: {
					messageId: emailId,
					emailAccountId: accountId,
				},
				data: {
					status: EmailStatus.OPENED,
				},
			})
			.catch(() => {}) // no-op if email not found
	},
})
