import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type MessageUpdatedWebhookSchema} from '~/utils/email_engine.server'

export const handleMessageUpdatedEmailWebhookTask = task({
	id: 'handle-updated-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof MessageUpdatedWebhookSchema>}) => {
		const flags = data.data.changes.flags
		if (flags.value.includes('\\Seen')) {
			await prisma.email
				.update({
					where: {
						emailEngineId: data.data.id,
						emailAccountId: data.account,
					},
					data: {
						seen: true,
					},
				})
				.catch(() => {}) // no-op if the email is not found
		}
	},
})
