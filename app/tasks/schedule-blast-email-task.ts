import {upsertCommunication} from '@/utils/communication/communication.server'
import {prisma} from '@/utils/data/db.server'
import {computeSendAt} from '@/utils/events/campaigns/campaigns.server'
import {EMAILS_QUEUE} from '@/utils/providers/trigger.server'
import {idempotencyKeys, logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds} from 'date-fns'
import {TemplateType} from '~/prisma/client'
import {
	SEND_BLAST_EMAIL_TASK_ID,
	sendBlastEmailTask,
} from './send-blast-email-task'

type ScheduleBlastEmailTaskPayload = {
	eventId: string
	templateId: string
	guestId: string
}
export const scheduleBlastEmailTask = task({
	id: 'schedule-blast-email',
	queue: {
		name: EMAILS_QUEUE,
	},
	run: async ({
		eventId,
		templateId,
		guestId,
	}: ScheduleBlastEmailTaskPayload) => {
		await upsertCommunication({
			guestId,
			templateId,
		})
		const communication = await logger.trace(
			'fetch-communication',
			async function (span) {
				span.setAttribute('template.id', templateId)
				span.setAttribute('guest.id', guestId)
				return await prisma.communication.findFirstOrThrow({
					where: {
						guestId: guestId,
						template: {id: templateId, type: TemplateType.BLAST},
					},
					select: {
						id: true,
						messageId: true,
						template: {
							select: {
								type: true,
							},
						},
					},
				})
			},
		)

		if (communication.messageId) {
			logger.info('Communication already sent', {guestId, templateId})
			return
		}

		await logger.trace('fetch-guest', async function (span) {
			span.setAttribute('guest.id', guestId)
			return await prisma.guest.findUniqueOrThrow({
				where: {id: guestId},
				select: {
					id: true,
				},
			})
		})

		const sendAt = await computeSendAt({
			communicationId: communication.id,
		})
		const idempotencyKey = await idempotencyKeys.create(
			[guestId, eventId, communication.id, SEND_BLAST_EMAIL_TASK_ID],
			{scope: 'global'},
		)

		if (!sendAt) {
			await sendBlastEmailTask.trigger(
				{
					guestId,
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
			const result = await sendBlastEmailTask.trigger(
				{
					guestId,
					communicationId: communication.id,
				},
				{
					tags: [
						`guestId:${guestId}`,
						`eventId:${eventId}`,
						`communicationId:${communication.id}`,
					],
					idempotencyKey,
					delay: sendAt,
					ttl: Math.abs(differenceInSeconds(sendAt, new Date())) + 60 * 60 * 24,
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
	},
})
