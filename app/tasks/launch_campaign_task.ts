import {ReviewStatus} from '@prisma/client'
import {idempotencyKeys, logger, task} from '@trigger.dev/sdk/v3'
import {chunk} from '~/utils/array'
import {prisma} from '~/utils/db.server'
import {hash, TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/trigger.server'
import {scheduleEmailTask} from './schedule_email_task'

export const LAUNCH_CAMPAIGN_TASK_ID = 'launch-campaign'

export const launchCampaignTask = task({
	id: LAUNCH_CAMPAIGN_TASK_ID,
	run: async ({eventId}: {eventId: string}) => {
		const event = await prisma.event.findUnique({
			where: {id: eventId},
			select: {
				id: true,
				cancelledAt: true,
				guests: {
					select: {id: true},
					where: {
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
		for (const guestChunk of guests) {
			await scheduleEmailTask.batchTrigger(
				await Promise.all(
					guestChunk.map(async guest => {
						const payload = {
							guestId: guest.id,
							eventId: event.id,
						}
						const idempotencyKey = await idempotencyKeys.create(hash(payload))
						return {
							payload: {
								eventId: event.id,
								guestId: guest.id,
							},
							options: {
								idempotencyKey,
							},
						}
					}),
				),
			)
		}
	},
})
