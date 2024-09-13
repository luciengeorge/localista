import {task} from '@trigger.dev/sdk/v3'
import {EmailEngineWebhookSchema} from '~/utils/email_engine.server'
import {handleMessageNewEmailWebhookTask} from './handle_message_new_email_webhook_task'
import {handleMessageUpdatedEmailWebhookTask} from './handle_message_updated_email_webhook'

export const handleEmailWebhookTask = task({
	id: 'handle-email-webhook',
	run: async ({data}: any) => {
		const result = EmailEngineWebhookSchema.safeParse(data)
		console.log(JSON.stringify(data))
		if (!result.success) {
			console.error(result.error.errors)
			return
		}
		switch (result.data.event) {
			case 'messageNew':
				handleMessageNewEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageUpdated':
				handleMessageUpdatedEmailWebhookTask.trigger({data: result.data})
				break
			default:
				throw new Error('Invalid event')
		}
	},
})
