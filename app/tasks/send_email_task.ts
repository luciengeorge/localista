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
import {captureException} from '@sentry/remix'
import {task} from '@trigger.dev/sdk/v3'
import {format, getTime} from 'date-fns'
import {convert} from 'html-to-text'
import {computeSendAt} from '~/utils/campaign.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
import {saveEmailToDbTask} from './save_email_to_db_task'

type GuestType = Pick<Guest, 'id' | 'channel'> & {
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
	}[]
}

type SendEmailTaskPayload = {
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
	user: Pick<User, 'id' | 'name'> & {
		emailAccount: Pick<EmailAccount, 'email' | 'accountId'> | null
	}
}

export const sendEmailTask = task({
	id: 'send-email',
	run: async ({guest, event, user}: SendEmailTaskPayload) => {
		if (!guest.contact.email) return
		if (!user?.emailAccount) return
		const template = guest.communications[0].template
		for (const communication of guest.communications) {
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
		}

		try {
			const renderedHtml = Mustache.render(template.body, {
				firstName: guest.contact.firstName,
				lastName: guest.contact.lastName,
				eventName: event.title,
				eventDescription: event.description,
				eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
				eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
				eventStartTime: getTime(event.startDate),
				eventEndTime: getTime(event.endDate),
				eventLocation: event.address ? formatAddress(event.address) : 'TBD',
				eventLink: getEventPublicUrl(event.id, event.client.slug),
			})

			const response = await sendEmail({
				to: {
					name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
					address: guest.contact.email,
				},
				from: {
					name: user.name,
					address: user.emailAccount.email,
				},
				subject: template.subject || undefined,
				text: convert(renderedHtml),
				html: renderedHtml,
				previewText: template.previewText || undefined,
				accountId: user.emailAccount.accountId,
			})
			if ('error' in response) {
				captureException(response.error)
				return
			}
			const email = await saveEmailToDbTask.triggerAndWait({
				messageId: response.messageId,
				accountId: user.emailAccount.accountId,
				userId: user.id,
			})
			if (!email) return

			await prisma.communication
				.update({
					where: {
						guestId_templateId: {
							guestId: guest.id,
							templateId: template.id,
						},
					},
					data: {
						messageId: email.id,
						body: renderedHtml,
						rawBody: template.rawBody || undefined,
						subject: template.subject,
						previewText: template.previewText,
					},
				})
				.catch(e => {
					captureException(e)
				})
		} catch (e) {
			captureException(e)
		}
	},
})
