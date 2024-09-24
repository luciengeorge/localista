import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type MessageDeletedWebhookSchema} from '~/utils/email_engine.server'

export const handleMessageDeletedEmailWebhookTask = task({
	id: 'handle-message-deleted-email-webhook',
	run: async ({data}: {data: z.infer<typeof MessageDeletedWebhookSchema>}) => {
		// no-op
	},
})
