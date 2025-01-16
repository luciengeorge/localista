import {task} from '@trigger.dev/sdk/v3'
import {setAppsignalError} from '~/utils/appsignal.server'
import {EmailEngineWebhookSchema} from '~/utils/email_engine.server'
import {handleMessageNewEmailWebhookTask} from './handle_message_new_email_webhook_task'
import {handleMessageUpdatedEmailWebhookTask} from './handle_message_updated_email_webhook_task'
import {handleTrackOpenEmailWebhookTask} from './handle_track_open_email_webhook_task'
import {saveEmailToDbTask} from './save_email_to_db_task'

export const handleEmailWebhookTask = task({
	id: 'handle-email-webhook',
	run: async ({data}: any) => {
		const result = EmailEngineWebhookSchema.safeParse(data)
		if (!result.success) {
			setAppsignalError(result.error)
			return
		}
		switch (result.data.event) {
			case 'messageNew':
				handleMessageNewEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageUpdated':
				handleMessageUpdatedEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageDeleted':
				// no-op
				break
			case 'trackOpen':
				handleTrackOpenEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageSent':
				await saveEmailToDbTask.trigger({
					messageId: result.data.data.messageId,
					accountId: result.data.account,
				})
				break
			default:
				throw new Error('Invalid event')
		}
	},
})
