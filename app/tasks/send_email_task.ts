import {Maily, type JSONContent} from '@maily-to/render'
import {
	Rsvp,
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
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {setAppsignalError} from '~/utils/appsignal.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {saveEmailToDbTask} from './save_email_to_db_task'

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

type SendEmailTaskPayload = {
	guest: GuestType
	event: Pick<
		Event,
		| 'id'
		| 'title'
		| 'description'
		| 'startDate'
		| 'endDate'
		| 'externalLandingPageUrl'
		| 'cancelledAt'
		| 'timezone'
	> & {
		address: Pick<
			Address,
			'street' | 'street2' | 'city' | 'state' | 'postalCode' | 'country'
		> | null
	} & {
		client: Pick<Client, 'slug'> & {
			defaultEmailAccount:
				| (Pick<EmailAccount, 'id' | 'email' | 'accountId'> & {
						user: Pick<User, 'firstName' | 'lastName'>
				  })
				| null
		}
	}
	user: Pick<User, 'id' | 'firstName' | 'lastName'> & {
		emailAccount: Pick<EmailAccount, 'email' | 'accountId'> | null
	}
	template: Pick<
		Template,
		'id' | 'subject' | 'body' | 'rawBody' | 'previewText' | 'type'
	>
}

export const sendEmailTask = task({
	id: 'send-email',
	run: async ({guest, event, template, user}: SendEmailTaskPayload) => {
		if (!user?.emailAccount) return
		if (event.cancelledAt) return
		if (!event.client.defaultEmailAccount) return
		if (template.type === TemplateType.FOLLOW_UP && guest.rsvp !== Rsvp.PENDING)
			return
		if (template.type === TemplateType.POST_EVENT && guest.rsvp !== Rsvp.YES)
			return
		if (template.type === TemplateType.REMINDER && guest.rsvp !== Rsvp.YES)
			return

		try {
			const templateBody = (template.rawBody || {}) as JSONContent
			const maily = new Maily(templateBody)
			const startDate = toZonedTime(event.startDate, event.timezone)
			const endDate = toZonedTime(event.endDate, event.timezone)
			maily.setVariableValues({
				firstName: guest.contact.firstName,
				lastName: guest.contact.lastName,
				eventName: event.title,
				eventDescription: event.description || '',
				eventStartDate: format(startDate, 'EEEE, MMMM d, yyyy'),
				eventEndDate: format(endDate, 'EEEE, MMMM d, yyyy'),
				eventStartTime: format(startDate, 'hh:mm aaa'),
				eventEndTime: format(endDate, 'hh:mm aaa'),
				eventLocation: event.address ? formatAddress(event.address) : 'TBD',
				eventLink: getEventPublicUrl({
					eventId: event.id,
					clientSlug: event.client.slug,
					token: guest.token,
					externalUrl: event.externalLandingPageUrl,
				}),
			})
			const renderedHtml = await maily.render()
			const renderedText = await maily.render({plainText: true})

			const name = `${event.client.defaultEmailAccount.user.firstName} ${event.client.defaultEmailAccount.user.lastName}`
			const response = await sendEmail({
				to: {
					name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
					address: guest.contact.email,
				},
				from: {
					name,
					address: event.client.defaultEmailAccount.email,
				},
				subject: template.subject || undefined,
				text: renderedText,
				html: renderedHtml,
				previewText: template.previewText || undefined,
				accountId: event.client.defaultEmailAccount.accountId,
			})

			if ('error' in response) {
				await prisma.event.update({
					where: {id: event.id},
					data: {campaignSentAt: null},
				})
				setAppsignalError(response)
				return
			}
			const result = await saveEmailToDbTask.triggerAndWait({
				messageId: response.messageId,
				accountId: event.client.defaultEmailAccount.accountId,
				userId: user.id,
			})
			if (!result.ok || !result.output) return

			await prisma.communication
				.update({
					where: {
						guestId_templateId: {
							guestId: guest.id,
							templateId: template.id,
						},
					},
					data: {
						messageId: result.output.id,
						body: renderedHtml,
						rawBody: template.rawBody || undefined,
						subject: template.subject,
						previewText: template.previewText,
					},
				})
				.catch(e => {
					setAppsignalError(e)
				})
		} catch (e) {
			setAppsignalError(e)
		}
	},
})
