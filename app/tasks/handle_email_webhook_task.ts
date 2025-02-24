import {logger, task} from '@trigger.dev/sdk/v3'
import {setAppsignalError} from '~/utils/appsignal.server'
import {EmailEngineWebhookSchema} from '~/utils/email_engine/schemas'
import {handleMessageBouncedWebhookTask} from './handle_message_bounced_webhook_task'
import {handleMessageFailedWebhookTask} from './handle_message_failed_webhook_task'
import {handleMessageNewEmailWebhookTask} from './handle_message_new_email_webhook_task'
import {handleMessageUpdatedEmailWebhookTask} from './handle_message_updated_email_webhook_task'
import {handleTrackClickWebhookTask} from './handle_track_click_webhook_task'
import {handleTrackOpenEmailWebhookTask} from './handle_track_open_email_webhook_task'
import {handleMessageDeliveryErrorWebhookTask} from './handleMessageDeliveryErrorWebhookTask'
import {saveEmailToDbTask} from './save_email_to_db_task'

export const handleEmailWebhookTask = task({
	id: 'handle-email-webhook',
	run: async ({data}: any) => {
		const result = EmailEngineWebhookSchema.safeParse(data)
		logger.log(data.event)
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
			case 'trackClick':
				handleTrackClickWebhookTask.trigger({data: result.data})
				break
			case 'messageSent':
				await saveEmailToDbTask.trigger(
					{
						messageId: result.data.data.messageId,
						accountId: result.data.account,
					},
					{delay: '1m'},
				)
				break
			case 'messageFailed':
				handleMessageFailedWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			case 'messageBounced':
				handleMessageBouncedWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			case 'messageDeliveryError':
				handleMessageDeliveryErrorWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			default:
				throw new Error('Invalid event')
		}
	},
})
