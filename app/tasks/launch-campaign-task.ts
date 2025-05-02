import {ReviewStatus} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {prisma} from '~/utils/data/db.server'
import {getIsPaidEvent} from '~/utils/events/events.server'
import {chunk} from '~/utils/misc/array'
import {
	EMAILS_QUEUE,
	TRIGGER_BATCH_SIZE_LIMIT,
} from '~/utils/providers/trigger.server'
import {StripePaymentIntentStatusSchema} from '~/utils/stripe/schemas'
import {scheduleEmailTask} from './schedule-email-task'

export const LAUNCH_CAMPAIGN_TASK_ID = 'launch-campaign'

export const launchCampaignTask = task({
	id: LAUNCH_CAMPAIGN_TASK_ID,
	queue: {
		name: EMAILS_QUEUE,
	},
	run: async ({eventId}: {eventId: string}) => {
		const event = await prisma.event.findUnique({
			where: {id: eventId},
			select: {
				id: true,
				cancelledAt: true,
				waitlistEnabledAt: true,
				ticketPriceCents: true,
				client: {
					select: {
						stripeAccount: {
							select: {
								id: true,
								stripeId: true,
								chargesEnabled: true,
								detailsSubmitted: true,
							},
						},
					},
				},
			},
		})

		if (!event) {
			logger.error('Event not found', {eventId})
			throw new Error('Event not found')
		}

		if (event.cancelledAt) {
			logger.warn('Event cancelled', {eventId})
			return
		}

		const isPaidEvent = getIsPaidEvent(event, event.client)

		const guests = await prisma.guest.findMany({
			where: {
				eventId: event.id,
				...(event.waitlistEnabledAt
					? {
							reviewStatus: ReviewStatus.APPROVED,
						}
					: {}),
				...(isPaidEvent
					? {
							payments: {
								some: {
									status: StripePaymentIntentStatusSchema.Values.succeeded,
								},
							},
						}
					: {}),
			},
			select: {id: true},
		})

		if (guests.length === 0) {
			logger.warn('No guests found', {eventId})
			return
		}
		const guestChunks = chunk<(typeof guests)[number]>(
			guests,
			TRIGGER_BATCH_SIZE_LIMIT,
		)
		try {
			for (const guestChunk of guestChunks) {
				await scheduleEmailTask.batchTrigger(
					await Promise.all(
						guestChunk.map(async guest => {
							return {
								payload: {
									eventId: event.id,
									guestId: guest.id,
								},
								options: {
									tags: [`guestId:${guest.id}`, `eventId:${event.id}`],
								},
							}
						}),
					),
				)
			}
		} catch (error) {
			logger.error('Error launching campaign', {eventId, error})
			sendAppsignalError(error)
		}
	},
})
