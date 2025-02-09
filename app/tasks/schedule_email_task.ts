import {logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds, isAfter, isBefore} from 'date-fns'
import {computeSendAt} from '~/utils/campaign.server'
import {upsertCommunication} from '~/utils/communication.server'
import {prisma} from '~/utils/db.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/emails/schemas'
import {sendEmailTask} from './send_email_task'

type ScheduleEmailTaskPayload = {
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
				},
			})
		})
		if (!guest) {
			logger.error('Guest not found', {guestId})
			throw new Error('Guest not found')
		}

		const event = await logger.trace('fetch-event', async function (span) {
			span.setAttribute('event.id', eventId)
			return await prisma.event.findUnique({
				where: {id: eventId},
				select: {
					id: true,
					cancelledAt: true,
					campaignSentAt: true,
				},
			})
		})
		if (!event) {
			logger.error('Event not found', {eventId})
			throw new Error('Event not found')
		}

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

			if (!sendAt) {
				await sendEmailTask.trigger({
					guestId,
					eventId,
					communicationId: communication.id,
				})
			} else {
				const result = await sendEmailTask.trigger(
					{
						guestId,
						eventId,
						communicationId: communication.id,
					},
					{
						delay: sendAt,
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
