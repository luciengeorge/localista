import {Maily, type JSONContent} from '@maily-to/render'
import {type JsonValue} from '@prisma/client/runtime/library'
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
import {EMAILS_QUEUE} from '~/utils/providers/trigger.server'

type SendEmailTaskPayload = {
	guestId: string
	eventId: string
	communicationId: string
}

export const SEND_EMAIL_TASK_ID = 'send-email'

export const sendEmailTask = task({
	id: SEND_EMAIL_TASK_ID,
	queue: {
		name: EMAILS_QUEUE,
	},
	retry: {
		maxAttempts: 1,
	},
	run: async ({guestId, eventId, communicationId}: SendEmailTaskPayload) => {
		try {
			const guest = await logger.trace('fetch-guest', async function (span) {
				span.setAttribute('guest.id', guestId)
				return await prisma.guest.findUniqueOrThrow({
					where: {id: guestId},
					select: {
						id: true,
						rsvp: true,
						token: true,
						reviewStatus: true,
						payments: {
							select: {
								status: true,
							},
						},
						event: {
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
								ticketPriceCents: true,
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
										stripeAccount: {
											select: {
												stripeId: true,
												chargesEnabled: true,
												detailsSubmitted: true,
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
						},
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

			const event = guest.event

			const communication = await logger.trace(
				'fetch-communication',
				async function (span) {
					span.setAttribute('communication.id', communicationId)
					return await prisma.communication.findUniqueOrThrow({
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
			const template = communication.template
			const emailAccount =
				communication.template.emailAccount ?? event.client.defaultEmailAccount
			if (!emailAccount) {
				throw new Error('No email account found')
			}

			const emailAccountName = `${emailAccount.user.firstName} ${emailAccount.user.lastName}`
			const skipEmail = await shouldSkipEmail({
				guest,
				client: event.client,
				event,
				communication,
				accountId: emailAccount.accountId,
			})
			if (skipEmail) return
			const templateBody = (communication.rawBody ||
				template.rawBody ||
				{}) as JSONContent
			const maily = new Maily(templateBody)
			const startDate = toZonedTime(event.startDate, event.timezone)
			const endDate = toZonedTime(event.endDate, event.timezone)
			const qrCodeUrl = await QrCode.toDataURL(guest.id)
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
				taskId: SEND_EMAIL_TASK_ID,
				payload: {guestId, eventId, communicationId},
			})
			logger.error('Error:', {error, appSignalUID})
			throw error
		}
	},
})
