import {
	SCHEDULE_EMAIL_TASK_ID,
	scheduleEmailTask,
} from '@/tasks/schedule-email-task'
import {
	Reference,
	Relativeness,
	Rsvp,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {captureException} from '@sentry/react-router'
import {idempotencyKeys, runs} from '@trigger.dev/sdk/v3'
import {add, isEqual, sub} from 'date-fns'
import {prisma} from '../data/db.server'
import {computeSendAt} from '../events/campaigns/campaigns.server'
import {CAMPAIGN_TEMPLATES} from './emails/schemas'

export async function computeTaskDelay(templateId: string) {
	const template = await prisma.template.findUnique({
		where: {
			id: templateId,
		},
		select: {
			relativeness: true,
			days: true,
			timeRelation: true,
			reference: true,
			sendAt: true,
			event: {
				select: {
					id: true,
					startDate: true,
					endDate: true,
				},
			},
		},
	})

	if (!template || !template.event) {
		throw new Error('Template not found')
	}

	const {relativeness, days, timeRelation, reference} = template

	if (relativeness === Relativeness.NOW) {
		return undefined
	}

	if (relativeness === Relativeness.ON) {
		return template.sendAt
	}

	if (relativeness === Relativeness.IN) {
		if (reference === Reference.EVENT_START) {
			const {startDate} = template.event

			if (timeRelation === TimeRelation.BEFORE) {
				return sub(startDate, {days: days ?? 0})
			} else if (timeRelation === TimeRelation.AFTER) {
				return add(startDate, {days: days ?? 0})
			}
		}

		if (reference === Reference.EVENT_END) {
			const {endDate} = template.event

			if (timeRelation === TimeRelation.BEFORE) {
				return sub(endDate, {days: days ?? 0})
			} else if (timeRelation === TimeRelation.AFTER) {
				return add(endDate, {days: days ?? 0})
			}
		}
	}
}

export async function upsertCommunication({
	guestId,
	templateId,
}: {
	guestId: string
	templateId: string
}) {
	const [template, guest] = await prisma.$transaction([
		prisma.template.findUniqueOrThrow({
			where: {id: templateId},
			select: {
				id: true,
				channel: true,
				event: {select: {id: true, campaignSentAt: true}},
				type: true,
			},
		}),
		prisma.guest.findUniqueOrThrow({
			where: {id: guestId},
			select: {rsvp: true},
		}),
	])

	if (template.type === TemplateType.CONFIRMATION && guest.rsvp !== Rsvp.YES)
		return

	const data = {
		guestId,
		templateId: template.id,
		channel: template.channel,
	}
	try {
		const communication = await prisma.communication.upsert({
			where: {
				guestId_templateId: {
					guestId,
					templateId: template.id,
				},
			},
			create: data,
			update: data,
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
	} catch (error) {
		captureException(error)
	}
	if (
		template.event?.campaignSentAt &&
		template.type &&
		CAMPAIGN_TEMPLATES.includes(template.type)
	) {
		const idempotencyKey = await idempotencyKeys.create(
			[guestId, template.event.id, SCHEDULE_EMAIL_TASK_ID],
			{scope: 'global'},
		)
		try {
			void scheduleEmailTask.trigger(
				{
					guestId,
					eventId: template.event.id,
				},
				{
					tags: [`guestId:${guestId}`, `eventId:${template.event.id}`],
					idempotencyKey,
				},
			)
		} catch (error) {
			captureException(error)
		}
	}
}
