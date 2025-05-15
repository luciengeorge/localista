import {add, sub} from 'date-fns'
import {
	Reference,
	Relativeness,
	TemplateType,
	TimeRelation,
} from '~/prisma/client'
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
		return template.sendAt ?? undefined
	}

	if (template.reference === Reference.EVENT_START) {
		return template.timeRelation === TimeRelation.AFTER
			? add(event.startDate, {days: template.days ?? 0})
			: sub(event.startDate, {days: template.days ?? 0})
	}

	if (template.reference === Reference.EVENT_END) {
		return template.timeRelation === TimeRelation.AFTER
			? add(event.endDate, {days: template.days ?? 0})
			: sub(event.endDate, {days: template.days ?? 0})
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
				? add(new Date(), {days: template.days ?? 0})
				: sub(new Date(), {days: template.days ?? 0})
		}

		return template.timeRelation === TimeRelation.AFTER
			? add(referenceSentAt, {days: template.days ?? 0})
			: sub(referenceSentAt, {days: template.days ?? 0})
	}

	return undefined
}
