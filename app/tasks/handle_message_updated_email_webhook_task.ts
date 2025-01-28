import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {prisma} from '~/utils/db.server'
import {type MessageUpdatedWebhookSchema} from '~/utils/email_engine/schemas'

export const handleMessageUpdatedEmailWebhookTask = task({
	id: 'handle-updated-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof MessageUpdatedWebhookSchema>}) => {
		const flags = data.data.changes.flags
		const existingEmail = await prisma.email.findUnique({
			where: {
				emailEngineId: data.data.id,
				emailAccountId: data.account,
			},
			select: {id: true},
		})

		if (flags.value.includes('\\Seen') && existingEmail?.id) {
			await prisma.email
				.update({
					where: {
						id: existingEmail.id,
					},
					data: {
						seen: true,
					},
				})
				.catch(() => {}) // no-op if the email is not found
		}
	},
})
