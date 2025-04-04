import {ReviewStatus} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {prisma} from '~/utils/data/db.server'
import {chunk} from '~/utils/misc/array'
import {
	EMAILS_QUEUE,
	TRIGGER_BATCH_SIZE_LIMIT,
} from '~/utils/providers/trigger.server'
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
				guests: {
					select: {id: true},
					where: {
						contact: {
							email: {not: null},
						},
						OR: [
							{
								event: {waitlistEnabledAt: {not: null}},
								reviewStatus: ReviewStatus.APPROVED,
							},
							{event: {waitlistEnabledAt: null}},
						],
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

		if (event.guests.length === 0) {
			logger.warn('No guests found', {eventId})
			return
		}
		const guests = chunk<(typeof event.guests)[number]>(
			event.guests,
			TRIGGER_BATCH_SIZE_LIMIT,
		)
		try {
			for (const guestChunk of guests) {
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
