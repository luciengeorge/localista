import {
	Rsvp,
	TemplateType,
	type Communication,
	type Event,
	type Guest,
	type Template,
} from '@prisma/client'

export const CAMPAIGN_TEMPLATES: TemplateType[] = [
	TemplateType.INVITATION,
	TemplateType.FOLLOW_UP,
	TemplateType.REMINDER,
	TemplateType.POST_EVENT,
]

export const AUTOMATED_TEMPLATES: TemplateType[] = [
	TemplateType.WAITLIST,
	TemplateType.APPROVED,
	TemplateType.REJECTED,
]

export function shouldSkipEmail({
	event,
	communication,
	guest,
}: {
	event: Pick<Event, 'cancelledAt'>
	guest: Pick<Guest, 'id' | 'rsvp'>
	communication: Pick<Communication, 'messageId'> & {
		template: Pick<Template, 'type'>
	}
}) {
	const template = communication.template
	if (!template.type || !CAMPAIGN_TEMPLATES.includes(template.type)) {
		return true
	}

	if (communication.messageId) {
		console.log('Communication already has a messageId, skipping email')
		return true
	}

	if (event.cancelledAt) {
		console.log('Event is cancelled, skipping email')
		return true
	}

	if (template.type === TemplateType.FOLLOW_UP && guest.rsvp !== Rsvp.PENDING) {
		console.log('Guest already RSVPed, skipping follow-up email')
		return true
	}
	if (
		template.type === TemplateType.REMINDER &&
		(guest.rsvp === Rsvp.NO || guest.rsvp === Rsvp.PENDING)
	) {
		console.log(
			'Guest is not attending or has not RSVPed, skipping reminder email',
		)
		return true
	}
	if (template.type === TemplateType.POST_EVENT && guest.rsvp !== Rsvp.YES) {
		console.log('Guest did not attend, skipping post-event email', {
			guestId: guest.id,
		})
		return true
	}
	return false
}
