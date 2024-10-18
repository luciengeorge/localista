import {
	Reference,
	Relativeness,
	TemplateType,
	type Address,
	type Client,
	type Contact,
	type EmailAccount,
	type Event,
	type Guest,
	type Template,
	type User,
} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'
import {sendEmailTask} from './send_email_task'

type GuestType = Pick<Guest, 'id' | 'channel' | 'rsvp' | 'token'> & {
	contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'>
} & {
	communications: {
		template: Pick<
			Template,
			| 'id'
			| 'subject'
			| 'body'
			| 'rawBody'
			| 'previewText'
			| 'type'
			| 'segments'
			| 'reference'
			| 'relativeness'
			| 'timeRelation'
			| 'days'
			| 'sendAt'
		>
		messageId: string | null
		id: string
		clickedAt: Date | null
	}[]
}

type ScheduleEmailTaskPayload = {
	guest: GuestType
	event: Pick<
		Event,
		'id' | 'title' | 'description' | 'startDate' | 'endDate'
	> & {
		address: Pick<
			Address,
			'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
		> | null
	} & {
		client: Pick<Client, 'slug'>
	}
	user: Pick<User, 'id' | 'firstName' | 'lastName'> & {
		emailAccount: Pick<EmailAccount, 'email' | 'accountId'> | null
	}
}

export const scheduleEmailTask = task({
	id: 'schedule-email',
	run: async ({guest, event, user}: ScheduleEmailTaskPayload) => {
		if (!guest.contact.email) return

		for (const communication of guest.communications) {
			const template = communication.template
			const invitationCommunication =
				communication.template.type !== TemplateType.INVITATION &&
				communication.template.relativeness === Relativeness.IN &&
				communication.template.reference === Reference.INVITATION_EMAIL
					? guest.communications.find(
							c => c.template.type === TemplateType.INVITATION,
						)
					: undefined

			const followUpCommunication =
				communication.template.type !== TemplateType.INVITATION &&
				communication.template.relativeness === Relativeness.IN &&
				communication.template.reference === Reference.FOLLOW_UP_EMAIL
					? guest.communications.find(
							c => c.template.type === TemplateType.FOLLOW_UP,
						)
					: undefined
			const sendAt = await computeSendAt({
				template,
				event,
				invitationCommunication,
				followUpCommunication,
			})
			if (!sendAt) {
				void sendEmailTask.trigger({
					guest,
					event,
					template,
					user,
				})
			} else {
				const result = await sendEmailTask.trigger(
					{
						guest,
						event,
						template,
						user,
					},
					{
						delay: sendAt,
					},
				)
				if (result.id) {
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
		}
	},
})
