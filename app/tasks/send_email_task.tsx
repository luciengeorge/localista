import {Maily, type JSONContent} from '@maily-to/render'
import {Rsvp} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {camelCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import DomPurify from 'isomorphic-dompurify'
import * as QrCode from 'qrcode'
import {type ReactElement} from 'react'
import {QrCode as QrCodeComponent} from '~/components/emails/qr_code'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {sendEmail} from '~/utils/communication/email-engine/helpers.server'
import {shouldSkipEmail} from '~/utils/communication/emails/helpers.server'
import {parseCustomFieldData} from '~/utils/custom-field/custom_field'
import {prisma} from '~/utils/data/db.server'
import {formatAddress, getEventPublicUrl} from '~/utils/events/events'
import {
	GDI_LIVE_EVENT_ID,
	REMINDER_LIVE_EVENT_ID,
} from '~/utils/events/events.server'

type SendEmailTaskPayload = {
	guestId: string
	eventId: string
	communicationId: string
}

export const SEND_EMAIL_TASK_ID = 'send-email'

export const sendEmailTask = task({
	id: SEND_EMAIL_TASK_ID,
	retry: {
		maxAttempts: 1,
	},
	run: async ({guestId, eventId, communicationId}: SendEmailTaskPayload) => {
		try {
			const guest = await logger.trace('fetch-guest', async function (span) {
				span.setAttribute('guest.id', guestId)
				return await prisma.guest.findUnique({
					where: {id: guestId},
					select: {
						id: true,
						rsvp: true,
						token: true,
						reviewStatus: true,
						contact: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								email: true,
								contactCustomFields: {
									select: {
										data: true,
										customField: {
											select: {
												id: true,
												name: true,
												datatype: true,
												defaultData: true,
											},
										},
									},
								},
							},
						},
						eventCheckIns: {
							select: {
								id: true,
							},
						},
					},
				})
			})
			if (!guest) throw new Error('Guest not found')

			const actualGuest =
				eventId === REMINDER_LIVE_EVENT_ID
					? await prisma.guest.findUnique({
							where: {
								eventId_contactId: {
									eventId: GDI_LIVE_EVENT_ID,
									contactId: guest.contact.id,
								},
								rsvp: Rsvp.YES,
							},
							select: {id: true},
						})
					: null

			const event = await logger.trace('fetch-event', async function (span) {
				span.setAttribute('event.id', eventId)
				return await prisma.event.findUnique({
					where: {id: eventId},
					select: {
						id: true,
						title: true,
						description: true,
						startDate: true,
						endDate: true,
						externalLandingPageUrl: true,
						cancelledAt: true,
						draft: true,
						timezone: true,
						waitlistEnabledAt: true,
						image: {
							select: {
								variants: {
									select: {url: true},
									take: 1,
								},
							},
						},
						client: {
							select: {
								slug: true,
								defaultEmailAccount: {
									select: {
										id: true,
										accountId: true,
										email: true,
										user: {select: {firstName: true, lastName: true}},
									},
								},
							},
						},
						address: {
							select: {
								street: true,
								street2: true,
								city: true,
								state: true,
								postalCode: true,
								country: true,
							},
						},
					},
				})
			})
			if (!event) throw new Error('Event not found')
			if (!event.client.defaultEmailAccount)
				throw new Error('No default email account found for event client')

			const communication = await logger.trace(
				'fetch-communication',
				async function (span) {
					span.setAttribute('communication.id', communicationId)
					return await prisma.communication.findUnique({
						where: {id: communicationId},
						select: {
							id: true,
							rawBody: true,
							subject: true,
							previewText: true,
							messageId: true,
							template: {
								select: {
									id: true,
									type: true,
									subject: true,
									previewText: true,
									rawBody: true,
									emailAccount: {
										select: {
											id: true,
											accountId: true,
											email: true,
											user: {select: {firstName: true, lastName: true}},
										},
									},
								},
							},
						},
					})
				},
			)
			if (!communication) throw new Error('Communication not found')
			const skipEmail = await shouldSkipEmail({
				guest,
				event,
				communication,
				accountId: event.client.defaultEmailAccount.accountId,
			})
			if (skipEmail) return

			const template = communication.template
			const emailAccount =
				communication.template.emailAccount ?? event.client.defaultEmailAccount
			const emailAccountName = `${emailAccount.user.firstName} ${emailAccount.user.lastName}`
			const templateBody = (communication.rawBody ||
				template.rawBody ||
				{}) as JSONContent
			const maily = new Maily(templateBody)
			const startDate = toZonedTime(event.startDate, event.timezone)
			const endDate = toZonedTime(event.endDate, event.timezone)
			const qrCodeUrl = await QrCode.toDataURL(
				eventId === REMINDER_LIVE_EVENT_ID && actualGuest?.id
					? actualGuest.id
					: guest.id,
			)
			const imageUrl = event.image?.variants[0]?.url
			const variables: {[key: string]: string | ReactElement} = {
				firstName: guest.contact.firstName,
				lastName: guest.contact.lastName,
				eventName: event.title,
				...(imageUrl ? {eventImage: imageUrl} : {}),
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
					...((customField.defaultData ?? {}) as Record<string, any>),
					...((contactCustomField.data ?? {}) as Record<string, any>),
				}
				variables[camelCase(customField.name)] =
					parseCustomFieldData({
						datatype: customField.datatype,
						defaultData: data,
						id: customField.id,
					})?.value?.toString() ?? ''
			}
			// @ts-expect-error
			maily.setVariableValues(variables)
			const renderedHtml = await maily.render()
			const renderedText = await maily.render({plainText: true})
			const subject = communication.subject || template.subject || undefined
			const previewText =
				communication.previewText || template.previewText || undefined
			const rawBody = communication.rawBody || template.rawBody || undefined
			const response = await sendEmail({
				to: {
					name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
					address:
						process.env.NODE_ENV === 'production'
							? guest.contact.email!
							: 'hello@localista.club',
				},
				from: {
					name: emailAccountName,
					address: emailAccount.email,
				},
				subject,
				text: renderedText,
				html: renderedHtml,
				previewText,
				accountId: emailAccount.accountId,
				headers: {
					'X-Communication-ID': communication.id,
					'X-Event-ID': event.id,
				},
			})
			logger.info('sendEmail() response', {response})

			if ('error' in response) {
				logger.error('Email engine sendEmail() responded with an error', {
					error: response.error,
					communicationId,
					guestId,
					eventId,
				})

				throw new Error(
					`email-engine sendEmail() responded with an error: ${response.error}`,
				)
			}

			await prisma.communication
				.update({
					where: {
						id: communication.id,
					},
					data: {
						messageId: response.messageId,
						body: DomPurify.sanitize(renderedHtml),
						rawBody,
						subject,
						previewText,
					},
				})
				.catch(error => {
					logger.error('Error updating communication', {
						error,
						renderedHtml,
						rawBody,
						subject,
						previewText,
						messageId: response.messageId,
					})
					throw error
				})
		} catch (error) {
			const appSignalUID = sendAppsignalError(error, {
				message: 'send-email task error',
				category: 'trigger.dev/email',
				taskId: 'send-email',
				payload: {guestId, eventId, communicationId},
			})
			logger.error('Error:', {error, appSignalUID})
			throw error
		}
	},
})
