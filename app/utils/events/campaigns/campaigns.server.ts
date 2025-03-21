import {
	Reference,
	Relativeness,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {add, sub} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {prisma} from '../../data/db.server'

type ComputeSendAtPayload = {
	communicationId: string
	processedCommunicationIds?: Set<string>
}

export async function computeSendAt({
	communicationId,
	processedCommunicationIds = new Set(),
}: ComputeSendAtPayload): Promise<Date | undefined> {
	if (processedCommunicationIds.has(communicationId)) {
		return undefined
	}
	processedCommunicationIds.add(communicationId)

	const communication = await prisma.communication.findUnique({
		where: {id: communicationId},
		select: {
			id: true,
			template: {
				select: {
					relativeness: true,
					sendAt: true,
					reference: true,
					timeRelation: true,
					days: true,
					type: true,
				},
			},
			guest: {
				select: {
					id: true,
					event: {
						select: {
							startDate: true,
							endDate: true,
							timezone: true,
						},
					},
				},
			},
		},
	})
	if (!communication) return undefined

	const {
		template,
		guest: {event},
	} = communication

	if (template.relativeness === Relativeness.NOW) {
		return undefined
	}

	if (template.relativeness === Relativeness.ON) {
		return template.sendAt
			? toZonedTime(template.sendAt, event.timezone)
			: undefined
	}

	if (template.reference === Reference.EVENT_START) {
		return template.timeRelation === TimeRelation.AFTER
			? add(toZonedTime(event.startDate, event.timezone), {
					days: template.days ?? 0,
				})
			: sub(toZonedTime(event.startDate, event.timezone), {
					days: template.days ?? 0,
				})
	}

	if (template.reference === Reference.EVENT_END) {
		return template.timeRelation === TimeRelation.AFTER
			? add(toZonedTime(event.endDate, event.timezone), {
					days: template.days ?? 0,
				})
			: sub(toZonedTime(event.endDate, event.timezone), {
					days: template.days ?? 0,
				})
	}

	if (
		template.reference === Reference.INVITATION_EMAIL ||
		template.reference === Reference.FOLLOW_UP_EMAIL
	) {
		const referencedTemplateType =
			template.reference === Reference.INVITATION_EMAIL
				? TemplateType.INVITATION
				: TemplateType.FOLLOW_UP
		const referencedCommunication = await prisma.communication.findFirst({
			where: {
				guestId: communication.guest.id,
				template: {
					type: referencedTemplateType,
				},
			},
			select: {
				id: true,
				messageId: true,
			},
		})

		if (!referencedCommunication) {
			return undefined
		}

		let referenceSentAt
		if (referencedCommunication.messageId) {
			const email = await prisma.email.findUnique({
				where: {id: referencedCommunication.messageId},
				select: {sentAt: true},
			})
			if (email) {
				referenceSentAt = email.sentAt
			}
		} else {
			referenceSentAt = await computeSendAt({
				communicationId: referencedCommunication.id,
				processedCommunicationIds,
			})
		}

		if (!referenceSentAt) {
			return template.timeRelation === TimeRelation.AFTER
				? add(toZonedTime(new Date(), event.timezone), {
						days: template.days ?? 0,
					})
				: sub(toZonedTime(new Date(), event.timezone), {
						days: template.days ?? 0,
					})
		}

		return template.timeRelation === TimeRelation.AFTER
			? add(toZonedTime(referenceSentAt, event.timezone), {
					days: template.days ?? 0,
				})
			: sub(toZonedTime(referenceSentAt, event.timezone), {
					days: template.days ?? 0,
				})
	}

	return undefined
}
