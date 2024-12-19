import {logger, task} from '@trigger.dev/sdk/v3'
import {differenceInSeconds} from 'date-fns'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'
import {sendEmailTask} from './send_email_task'

type ScheduleEmailTaskPayload = {
	guestId: string
	eventId: string
	userId: string
}

export const scheduleEmailTask = task({
	id: 'schedule-email',
	run: async ({guestId, eventId, userId}: ScheduleEmailTaskPayload) => {
		const guest = await prisma.guest.findUnique({
			where: {id: guestId},
			select: {
				id: true,
				communications: {
					select: {
						id: true,
					},
					where: {messageId: null},
					orderBy: {
						template: {
							type: 'asc',
						},
					},
				},
			},
		})
		if (!guest) {
			logger.error('Guest not found', {guestId})
			throw new Error('Guest not found')
		}

		for (const communication of guest.communications) {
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
