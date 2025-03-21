import {idempotencyKeys, logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds, isAfter, isBefore} from 'date-fns'
import {format} from 'date-fns-tz'
import {upsertCommunication} from '~/utils/communication/communication.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/communication/emails/schemas'
import {prisma} from '~/utils/data/db.server'
import {computeSendAt} from '~/utils/events/campaigns/campaigns.server'
import {SEND_EMAIL_TASK_ID, sendEmailTask} from './send_email_task'

export type ScheduleEmailTaskPayload = {
	guestId: string
	eventId: string
}

export const SCHEDULE_EMAIL_TASK_ID = 'schedule-email'

export const scheduleEmailTask = task({
	id: SCHEDULE_EMAIL_TASK_ID,
	run: async ({guestId, eventId}: ScheduleEmailTaskPayload) => {
		const guestCommunications = await logger.trace(
			'count-guest-communications',
			async function (span) {
				span.setAttribute('guest.id', guestId)
				return await prisma.communication.count({
					where: {
						guestId,
						template: {
							type: {
								in: CAMPAIGN_TEMPLATES,
							},
						},
					},
				})
			},
		)
		const templates = await logger.trace(
			'fetch-templates',
			async function (span) {
				span.setAttribute('event.id', eventId)
				return await prisma.template.findMany({
					where: {
						eventId,
						type: {
							in: CAMPAIGN_TEMPLATES,
						},
					},
					select: {
						id: true,
					},
				})
			},
		)
		if (guestCommunications !== templates.length) {
			await Promise.all(
				templates.map(template =>
					upsertCommunication({
						guestId,
						templateId: template.id,
					}),
				),
			)
		}
		const guest = await logger.trace('fetch-guest', async function (span) {
			span.setAttribute('guest.id', guestId)
			return await prisma.guest.findUnique({
				where: {id: guestId},
				select: {
					id: true,
					rsvp: true,
					createdAt: true,
					communications: {
						select: {
							id: true,
							messageId: true,
							template: {
								select: {
									type: true,
								},
							},
						},
						where: {
							messageId: null,
							template: {
								type: {
									in: CAMPAIGN_TEMPLATES,
								},
							},
						},
					},
					eventCheckIns: {
						select: {
							id: true,
						},
					},
					event: {
						select: {
							id: true,
							cancelledAt: true,
							campaignSentAt: true,
							timezone: true,
						},
					},
				},
			})
		})
		if (!guest) {
			logger.error('Guest not found', {guestId})
			throw new Error('Guest not found')
		}

		const event = guest.event

		for (const communication of guest.communications) {
			const sendAt = await computeSendAt({
				communicationId: communication.id,
			})

			if (sendAt && isBefore(sendAt, new Date())) {
				logger.info('Skipping communication because it is in the past', {
					communicationId: communication.id,
					sendAt,
					now: new Date(),
				})
				continue
			}

			if (
				!sendAt &&
				event.campaignSentAt &&
				isAfter(guest.createdAt, event.campaignSentAt)
			) {
				logger.info(
					'Skipping communication because guest was added after communication was sent',
				)
				continue
			}
			const idempotencyKey = await idempotencyKeys.create(
				[guestId, eventId, communication.id, SEND_EMAIL_TASK_ID],
				{scope: 'global'},
			)

			if (!sendAt) {
				await sendEmailTask.trigger(
					{
						guestId,
						eventId,
						communicationId: communication.id,
					},
					{
						tags: [
							`guestId:${guestId}`,
							`eventId:${eventId}`,
							`communicationId:${communication.id}`,
						],
						idempotencyKey,
					},
				)
			} else {
				const result = await sendEmailTask.trigger(
					{
						guestId,
						eventId,
						communicationId: communication.id,
					},
					{
						tags: [
							`guestId:${guestId}`,
							`eventId:${eventId}`,
							`communicationId:${communication.id}`,
						],
						idempotencyKey,
						delay: new Date(
							format(sendAt, 'yyyy-MM-dd HH:mm:ssXXXXX', {
								timeZone: event.timezone,
							}),
						),
						ttl:
							Math.abs(differenceInSeconds(sendAt, new Date())) + 60 * 60 * 24,
					},
				)

				await prisma.communication.update({
					where: {
						id: communication.id,
					},
					data: {
						triggerTaskId: result.id,
					},
				})
			}
		}
	},
})
