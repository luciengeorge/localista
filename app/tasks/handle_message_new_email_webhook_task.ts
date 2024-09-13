import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'
import {type EmailEngineWebhookSchema} from '~/utils/email_engine.server'

export const handleMessageNewEmailWebhookTask = task({
	id: 'handle-new-message-email-webhook',
	run: async ({data}: {data: z.infer<typeof EmailEngineWebhookSchema>}) => {
		console.log(data)
	},
})
