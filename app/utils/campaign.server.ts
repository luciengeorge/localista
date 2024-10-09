import {
	type Communication,
	type Event,
	type Guest,
	Reference,
	Relativeness,
	Rsvp,
	Segment,
	type Template,
	TimeRelation,
} from '@prisma/client'
import {add, sub} from 'date-fns'
import {prisma} from './db.server'

type TemplateType = Pick<
	Template,
	'reference' | 'relativeness' | 'timeRelation' | 'days' | 'sendAt'
>

type ComputeSendAtPayload = {
	template: TemplateType
	event: Pick<Event, 'startDate' | 'endDate'>
	invitationCommunication:
		| (Pick<Communication, 'id' | 'messageId'> & {
				template: Pick<Template, 'type'>
		  })
		| undefined
	followUpCommunication:
		| (Pick<Communication, 'id' | 'messageId'> & {
				template: Pick<Template, 'type'>
		  })
		| undefined
}

export async function computeSendAt({
	template,
	event,
	invitationCommunication,
	followUpCommunication,
}: ComputeSendAtPayload) {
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

	if (template.reference === Reference.INVITATION_EMAIL) {
		const email = invitationCommunication?.messageId
			? await prisma.email.findUnique({
					where: {
						id: invitationCommunication.messageId,
					},
					select: {
						sentAt: true,
					},
				})
			: undefined
		if (!email) return undefined

		const sentAt = email.sentAt

		return template.timeRelation === TimeRelation.AFTER
			? add(sentAt, {days: template.days ?? 0})
			: sub(sentAt, {days: template.days ?? 0})
	}

	if (template.reference === Reference.FOLLOW_UP_EMAIL) {
		const email = followUpCommunication?.messageId
			? await prisma.email.findUnique({
					where: {
						id: followUpCommunication.messageId,
					},
					select: {
						sentAt: true,
					},
				})
			: undefined
		if (!email) return undefined

		const sentAt = email.sentAt

		return template.timeRelation === TimeRelation.AFTER
			? add(sentAt, {days: template.days ?? 0})
			: sub(sentAt, {days: template.days ?? 0})
	}
}

type DetermineIfCommunicationShouldSendPayload = {
	segments: Segment[]
	guest: Pick<Guest, 'id' | 'rsvp'> & {
		communications: {
			messageId: string | null
			clickedAt: Date | null
		}[]
	}
}

export function determineIfCommunicationShouldSend({
	segments,
	guest,
}: DetermineIfCommunicationShouldSendPayload): boolean {
	if (segments.length === 0) return true
	if (segments.includes(Segment.ALL)) return true

	const hasOpenedEmail = guest.communications.some(
		comm => comm.messageId !== null,
	)
	const hasClickedEmail = guest.communications.some(comm => !!comm.clickedAt)
	const hasRepliedToEmail = guest.rsvp !== Rsvp.PENDING

	return segments.some(segment => {
		switch (segment) {
			case Segment.OPENED:
				return hasOpenedEmail
			case Segment.CLICKED:
				return hasClickedEmail
			case Segment.REPLIED:
				return hasRepliedToEmail
			case Segment.GOING:
				return guest.rsvp === Rsvp.YES
			case Segment.NOT_GOING:
				return guest.rsvp === Rsvp.NO
			case Segment.MAYBE:
				return guest.rsvp === Rsvp.MAYBE
			default:
				return false
		}
	})
}
