import {logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds} from 'date-fns'
import {computeSendAt} from '~/utils/campaign.server'
import {upsertCommunication} from '~/utils/communication.server'
import {prisma} from '~/utils/db.server'
import {shouldSkipEmail} from '~/utils/emails/helpers.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/emails/schemas'
import {sendEmailTask} from './send_email_task'

type ScheduleEmailTaskPayload = {
	guestId: string
	eventId: string
	userId: string
}

export const scheduleEmailTask = task({
	id: 'schedule-email',
	run: async ({guestId, eventId, userId}: ScheduleEmailTaskPayload) => {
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
				},
			})
		})
		if (!event) {
			logger.error('Event not found', {eventId})
			throw new Error('Event not found')
		}

		for (const communication of guest.communications) {
			const skipEmail = shouldSkipEmail({
				guest,
				event,
				communication,
			})
			if (skipEmail) continue

			const sendAt = await computeSendAt({
				communicationId: communication.id,
			})

			if (!sendAt) {
				await sendEmailTask.trigger({
					guestId,
					eventId,
					communicationId: communication.id,
					userId,
				})
			} else {
				const result = await sendEmailTask.trigger(
					{
						guestId,
						eventId,
						communicationId: communication.id,
						userId,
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
