import {QrCode as QrCodeComponent} from '@/components/emails/qr_code'
import {formatAddress, getEventPublicUrl} from '@/utils/events/events'
import {Maily, type JSONContent} from '@maily-to/render'
import {camelCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import * as QrCode from 'qrcode'
import {type ReactElement} from 'react'
import {
	Channel,
	ReviewStatus,
	Rsvp,
	TemplateType,
	type Address,
	type Client,
	type Communication,
	type Contact,
	type ContactCustomField,
	type CustomField,
	type EmailAccount,
	type Event,
	type EventCheckIn,
	type Guest,
	type Payment,
	type StripeAccount,
	type Template,
	type User,
} from '~/prisma/client'
import {type JsonValue} from '~/prisma/client/runtime/library'
import {parseCustomFieldData} from '../../custom-field/custom_field'
import {prisma} from '../../data/db.server'
import {createCalendarEvent, getIsPaidEvent} from '../../events/events.server'
import {searchMessages, sendEmail} from '../email-engine/helpers.server'
import {CAMPAIGN_TEMPLATES} from './schemas'

export async function shouldSkipEmail({
	event,
	client,
	communication,
	guest,
	accountId,
}: {
	event: Pick<
		Event,
		'id' | 'cancelledAt' | 'draft' | 'waitlistEnabledAt' | 'ticketPriceCents'
	>
	client: {
		stripeAccount: Pick<
			StripeAccount,
			'stripeId' | 'chargesEnabled' | 'detailsSubmitted'
		> | null
	}
	guest: Pick<Guest, 'id' | 'rsvp' | 'reviewStatus'> & {
		eventCheckIns: Pick<EventCheckIn, 'id'>[]
		contact: Pick<Contact, 'email'>
		payments: Pick<Payment, 'status'>[]
	}
	communication: Pick<Communication, 'messageId'> & {
		template: Pick<Template, 'type'>
	}
	accountId: string
}) {
	if (!guest.contact.email) {
		console.log('Guest has no email, skipping email')
		return true
	}

	const email = communication.messageId
		? (
				await searchMessages({
					accountId: accountId,
					messageId: communication.messageId,
				})
			).messages[0]
		: null
	const template = communication.template
	if (!template.type || !CAMPAIGN_TEMPLATES.includes(template.type)) {
		console.log('Template is not a campaign template, skipping email')
		return true
	}
	if (communication.messageId && email) {
		console.log('Communication already has a messageId, skipping email')
		return true
	}

	if (event.cancelledAt) {
		console.log('Event is cancelled, skipping email')
		return true
	}

	if (event.draft) {
		console.log('Event is draft, skipping email')
		return true
	}

	if (event.waitlistEnabledAt && guest.reviewStatus !== ReviewStatus.APPROVED) {
		console.log(
			'Event is a waitlist event and guest is not approved, skipping email',
		)
		return true
	}

	if (
		template.type === TemplateType.INVITATION &&
		guest.rsvp !== Rsvp.PENDING
	) {
		console.log('Guest already RSVPed, skipping invitation email')
		return true
	}

	if (guest.rsvp === Rsvp.NO) {
		console.log('Guest Rsvped NO, skipping email')
		return true
	}

	if (template.type === TemplateType.FOLLOW_UP && guest.rsvp !== Rsvp.PENDING) {
		console.log('Guest already RSVPed, skipping follow-up email')
		return true
	}
	if (template.type === TemplateType.REMINDER && guest.rsvp === Rsvp.PENDING) {
		console.log(
			'Guest is not attending or has not RSVPed, skipping reminder email',
		)
		return true
	}
	if (
		template.type === TemplateType.POST_EVENT &&
		guest.eventCheckIns.length === 0
	) {
		console.log('Guest did not attend, skipping post-event email', {
			guestId: guest.id,
		})
		return true
	}
	const isPaidEvent = getIsPaidEvent(event, client)
	if (isPaidEvent && guest.payments.length === 0) {
		console.log('Guest has no successful payments, skipping email')
		return true
	}

	return false
}

interface SendWaitlistAutomatedEmailProps {
	template: Pick<
		Template,
		'id' | 'rawBody' | 'subject' | 'previewText' | 'body' | 'type'
	> & {
		emailAccount:
			| (Pick<EmailAccount, 'email' | 'id' | 'accountId'> & {
					user: Pick<User, 'firstName' | 'lastName'>
			  })
			| null
	}
	guest: Pick<Guest, 'id' | 'token'> & {
		contact: Pick<Contact, 'firstName' | 'lastName' | 'email'> & {
			contactCustomFields: Array<
				Pick<ContactCustomField, 'data'> & {
					customField: Pick<
						CustomField,
						'id' | 'name' | 'datatype' | 'defaultData'
					>
				}
			>
		}
	}
	event: Pick<
		Event,
		| 'id'
		| 'title'
		| 'startDate'
		| 'endDate'
		| 'timezone'
		| 'description'
		| 'externalLandingPageUrl'
	> & {
		client: Pick<Client, 'slug'> & {
			defaultEmailAccount:
				| (Pick<EmailAccount, 'email' | 'accountId'> & {
						user: Pick<User, 'firstName' | 'lastName'>
				  })
				| null
		}
	} & {
		address: Pick<
			Address,
			| 'street'
			| 'street2'
			| 'city'
			| 'state'
			| 'postalCode'
			| 'country'
			| 'latitude'
			| 'longitude'
		> | null
	} & {
		user: Pick<User, 'firstName' | 'lastName' | 'email'>
	}
}

export async function sendWaitlistAutomatedEmail({
	template,
	guest,
	event,
}: SendWaitlistAutomatedEmailProps) {
	const emailAccount = template.emailAccount ?? event.client.defaultEmailAccount
	if (!emailAccount?.email) {
		return {}
	}
	if (!guest.contact.email) {
		return {}
	}
	const eventContent = await createCalendarEvent({
		id: event.id,
		title: event.title,
		description: event.description || '',
		location: event.address ? formatAddress(event.address) : '',
		startTime: event.startDate,
		endTime: event.endDate,
		organizer: {
			name: `${event.user.firstName} ${event.user.lastName}`,
			email: event.user.email,
		},
		status: 'CONFIRMED',
		geo:
			event.address?.latitude && event.address?.longitude
				? {
						lat: event.address.latitude,
						lon: event.address.longitude,
					}
				: undefined,
	})
	const communication = await prisma.communication.upsert({
		where: {
			guestId_templateId: {
				templateId: template.id,
				guestId: guest.id,
			},
		},
		create: {
			templateId: template.id,
			guestId: guest.id,
			channel: Channel.EMAIL,
		},
		update: {
			templateId: template.id,
			guestId: guest.id,
			channel: Channel.EMAIL,
		},
	})
	const maily = new Maily(template.rawBody as JSONContent)
	const startDate = toZonedTime(event.startDate, event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const qrCodeUrl = await QrCode.toDataURL(guest.id)
	const variables: {[key: string]: string | ReactElement} = {
		firstName: guest.contact.firstName,
		lastName: guest.contact.lastName,
		eventName: event.title,
		qrCode: <QrCodeComponent qrCodeUrl={qrCodeUrl} />,
		eventDescription: convert(event.description || ''),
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
	}
	for (const contactCustomField of guest.contact.contactCustomFields) {
		const customField = contactCustomField.customField
		const data = {
			...((customField.defaultData ?? {}) as Record<string, unknown>),
			...((contactCustomField.data ?? {}) as Record<string, unknown>),
		} as JsonValue
		variables[camelCase(customField.name)] =
			parseCustomFieldData({
				datatype: customField.datatype,
				defaultData: data,
				id: customField.id,
			})?.value?.toString() ?? ''
	}
	// @ts-expect-error - variables contain a react element
	maily.setVariableValues(variables)
	const renderedHtml = await maily.render()
	const renderedText = await maily.render({plainText: true})
	const subject = communication.subject || template.subject || undefined
	const previewText =
		communication.previewText || template.previewText || undefined
	const rawBody = communication.rawBody || template.rawBody || undefined
	const name = `${emailAccount.user.firstName} ${emailAccount.user.lastName}`
	const response = await sendEmail({
		to: {
			name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
			address: guest.contact.email,
		},
		from: {
			name,
			address: emailAccount.email,
		},
		subject,
		text: renderedText,
		html: renderedHtml,
		previewText,
		accountId: emailAccount.accountId,
		headers: {
			'X-Communication-ID': communication.id,
		},
		attachments:
			template.type === TemplateType.APPROVED
				? [
						{
							filename: 'event.ics',
							content: eventContent,
							contentType: 'text/calendar',
							contentDisposition: 'attachment',
						},
					]
				: [],
	})
	return {
		rawBody,
		renderedHtml,
		subject,
		previewText,
		response,
		communicationId: communication.id,
	}
}
