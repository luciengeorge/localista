import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type MessageUpdatedWebhookSchema} from '~/utils/email_engine.server'

export const handleMessageUpdatedEmailWebhookTask = task({
	id: 'handle-updated-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof MessageUpdatedWebhookSchema>}) => {
		console.log(data)
	},
})
