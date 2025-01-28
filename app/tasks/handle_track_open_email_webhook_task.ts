import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type TrackOpenWebhookSchema} from '~/utils/email_engine/schemas'

export const handleTrackOpenEmailWebhookTask = task({
	id: 'handle-track-open-email-webhook',
	run: async ({data}: {data: z.infer<typeof TrackOpenWebhookSchema>}) => {
		const accountId = data.account
		const emailId = data.data.messageId
		await prisma.email
			.updateMany({
				where: {
					messageId: emailId,
					emailAccountId: accountId,
				},
				data: {
					seen: true,
				},
			})
			.catch(() => {}) // no-op if email not found
	},
})
