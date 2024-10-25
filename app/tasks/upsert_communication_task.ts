import {type Channel, type Template} from '@prisma/client'
import {captureException} from '@sentry/remix'
import {runs, task} from '@trigger.dev/sdk/v3'
import {isEqual} from 'date-fns'
import {setAppsignalError} from '~/utils/appsignal.server'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'

type TemplateType = Pick<
	Template,
	'id' | 'reference' | 'relativeness' | 'timeRelation' | 'days' | 'sendAt'
>
type UpsertCommunicationTaskParams = {
	guestId: string
	channel: Channel
	template: TemplateType
}

export const upsertCommunicationTask = task({
	id: 'upsert-communication-task',
	run: async ({guestId, channel, template}: UpsertCommunicationTaskParams) => {
		const payload = {
			guestId,
			templateId: template.id,
			channel,
		}
		const communication = await prisma.communication.upsert({
			where: {
				guestId_templateId: {
					guestId: guestId,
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
			const invitationCommunication =
				(await prisma.communication.findUnique({
					where: {
						guestId_templateId: {
							guestId,
							templateId: template.id,
						},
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
				})) || undefined
			const followUpCommunication =
				(await prisma.communication.findUnique({
					where: {
						guestId_templateId: {
							guestId,
							templateId: template.id,
						},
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
				})) || undefined
			const event = communication.template.eventId
				? await prisma.event.findUnique({
						where: {
							id: communication.template.eventId,
						},
						select: {
							startDate: true,
							endDate: true,
						},
					})
				: null
			if ('error' in run) {
				setAppsignalError(run.error)
				captureException(run.error)
				return
			}

			if (run.delayedUntil && event) {
				const sendAt = await computeSendAt({
					template,
					event,
					invitationCommunication,
					followUpCommunication,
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
