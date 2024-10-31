import {captureException} from '@sentry/remix'
import {runs, task} from '@trigger.dev/sdk/v3'
import {isEqual} from 'date-fns'
import {setAppsignalError} from '~/utils/appsignal.server'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'

type UpsertCommunicationTaskParams = {
	guestId: string
	templateId: string
}

export const UPSERT_COMMUNICATION_TASK_ID = 'upsert-communication-task'

export const upsertCommunicationTask = task({
	id: UPSERT_COMMUNICATION_TASK_ID,
	run: async ({guestId, templateId}: UpsertCommunicationTaskParams) => {
		const template = await prisma.template.findUniqueOrThrow({
			where: {id: templateId},
			select: {id: true, channel: true},
		})

		const payload = {
			guestId,
			templateId: template.id,
			channel: template.channel,
		}
		const communication = await prisma.communication.upsert({
			where: {
				guestId_templateId: {
					guestId,
					templateId: template.id,
				},
			},
			create: payload,
			update: payload,
			select: {
				id: true,
				triggerTaskId: true,
				template: {
					select: {
						eventId: true,
					},
				},
			},
		})

		if (communication.triggerTaskId) {
			const run = await runs.retrieve(communication.triggerTaskId)
			if ('error' in run) {
				setAppsignalError(run.error)
				captureException(run.error)
				return
			}

			if (run.delayedUntil) {
				const sendAt = await computeSendAt({
					communicationId: communication.id,
				})
				const shouldReschedule = sendAt
					? !isEqual(run.delayedUntil, sendAt) && run.isQueued
					: true
				if (shouldReschedule) {
					await runs.reschedule(communication.triggerTaskId, {
						delay: sendAt || new Date(),
					})
				}
			}
		}
	},
})
