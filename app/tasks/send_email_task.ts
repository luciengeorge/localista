import {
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
import {setAppsignalError} from '~/utils/appsignal.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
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
	template: Pick<
		Template,
		'id' | 'subject' | 'body' | 'rawBody' | 'previewText' | 'type'
	>
}

export const sendEmailTask = task({
	id: 'send-email',
	run: async ({guest, event, template, user}: SendEmailTaskPayload) => {
		if (!user?.emailAccount) return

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
				eventLink: getEventPublicUrl({
					eventId: event.id,
					clientSlug: event.client.slug,
					token: guest.token,
					externalUrl: event.externalLandingPageUrl,
				}),
			})

			const name = `${user.firstName} ${user.lastName}`
			const response = await sendEmail({
				to: {
					name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
					address: guest.contact.email,
				},
				from: {
					name,
					address: user.emailAccount.email,
				},
				subject: template.subject || undefined,
				text: convert(renderedHtml),
				html: renderedHtml,
				previewText: template.previewText || undefined,
				accountId: user.emailAccount.accountId,
			})

			console.log('SEND_EMAIL_RESPONSE', JSON.stringify(response))
			if ('error' in response) {
				await prisma.event.update({
					where: {id: event.id},
					data: {campaignSentAt: null},
				})
				setAppsignalError(response)
				captureException(response.error)
				return
			}
			const result = await saveEmailToDbTask.triggerAndWait({
				messageId: response.messageId,
				accountId: user.emailAccount.accountId,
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
					captureException(e)
				})
		} catch (e) {
			setAppsignalError(e)
			captureException(e)
		}
	},
})
