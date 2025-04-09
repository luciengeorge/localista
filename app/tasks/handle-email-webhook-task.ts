import {logger, task} from '@trigger.dev/sdk/v3'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {fetchAccount} from '~/utils/communication/email-engine/helpers.server'
import {EmailEngineWebhookSchema} from '~/utils/communication/email-engine/schemas'
import {prisma} from '~/utils/data/db.server'
import {handleMessageDeliveryErrorWebhookTask} from './handle-message-delivery-error-webhook-task'
import {handleMessageNewEmailWebhookTask} from './handle-message-new-email-webhook-task'
import {handleTrackClickWebhookTask} from './handle-track-click-webhook-task'
import {handleTrackOpenEmailWebhookTask} from './handle-track-open-email-webhook-task'
import {handleMessageBouncedWebhookTask} from './handle_message_bounced_webhook_task'
import {handleMessageFailedWebhookTask} from './handle_message_failed_webhook_task'
import {handleMessageUpdatedEmailWebhookTask} from './handle_message_updated_email_webhook_task'
import {saveEmailToDbTask} from './save-email-to-db-task'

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
				void handleMessageNewEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageUpdated':
				void handleMessageUpdatedEmailWebhookTask.trigger({data: result.data})
				break
			case 'messageDeleted':
				// no-op
				break
			case 'trackOpen':
				void handleTrackOpenEmailWebhookTask.trigger({data: result.data})
				break
			case 'trackClick':
				void handleTrackClickWebhookTask.trigger({data: result.data})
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
				void handleMessageFailedWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			case 'messageBounced':
				void handleMessageBouncedWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			case 'messageDeliveryError':
				void handleMessageDeliveryErrorWebhookTask.trigger(
					{data: result.data},
					{delay: '1m'},
				)
				break
			case 'authenticationSuccess': {
				// no-op
				break
			}
			case 'authenticationError': {
				logger.error('Error', result.data)
				throw new Error('Authentication error')
			}
			case 'connectError': {
				logger.error('Error', result.data)
				throw new Error('Connect error')
			}
			case 'accountAdded': {
				// no-op
				break
			}
			case 'accountInitialized': {
				const account = await fetchAccount(result.data.account)
				if (account) {
					await prisma.emailAccount
						.update({
							where: {
								accountId: account.account,
							},
							data: {
								state: account.state,
							},
						})
						.catch(() => {})
				}
				break
			}
			case 'accountDeleted': {
				await prisma.emailAccount
					.delete({
						where: {
							accountId: result.data.account,
						},
					})
					.catch(() => {})
				break
			}
			default:
				throw new Error('Invalid event')
		}
	},
})
