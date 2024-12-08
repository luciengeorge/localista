import {Maily, type JSONContent} from '@maily-to/render'
import {Rsvp, TemplateType} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {setAppsignalError} from '~/utils/appsignal.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'
import {formatAddress} from '~/utils/event_address'
import {getEventPublicUrl} from '~/utils/misc'
import {saveEmailToDbTask} from './save_email_to_db_task'

type SendEmailTaskPayload = {
	guestId: string
	eventId: string
	communicationId: string
	userId: string
}

export const sendEmailTask = task({
	id: 'send-email',
	run: async ({
		guestId,
		eventId,
		communicationId,
		userId,
	}: SendEmailTaskPayload) => {
		try {
			const user = await logger.trace('fetch-user', async function (span) {
				return await prisma.user.findUnique({
					where: {id: userId},
					select: {
						id: true,
						firstName: true,
						lastName: true,
						emailAccount: {
							select: {
								email: true,
								accountId: true,
							},
						},
					},
				})
			})
			if (!user) throw new Error('User not found')

			const guest = await logger.trace('fetch-guest', async function (span) {
				span.setAttribute('guest.id', guestId)
				return await prisma.guest.findUnique({
					where: {id: guestId},
					select: {
						id: true,
						rsvp: true,
						token: true,
						contact: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								email: true,
							},
						},
					},
				})
			})
			if (!guest) throw new Error('Guest not found')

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
						timezone: true,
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
							template: {
								select: {
									id: true,
									type: true,
									subject: true,
									previewText: true,
									rawBody: true,
								},
							},
						},
					})
				},
			)
			if (!communication) throw new Error('Communication not found')
			const template = communication?.template
			if (!template) throw new Error('Template not found')

			if (event?.cancelledAt) {
				logger.info('Event is cancelled, skipping email')
				return
			}
			if (
				template.type === TemplateType.FOLLOW_UP &&
				guest.rsvp !== Rsvp.PENDING
			) {
				logger.info('Guest already RSVPed, skipping follow-up email')
				return
			}
			if (template.type === TemplateType.REMINDER && guest.rsvp !== Rsvp.YES) {
				logger.info('Guest is not attending, skipping reminder email')
				return
			}
			if (
				template.type === TemplateType.POST_EVENT &&
				guest.rsvp !== Rsvp.YES
			) {
				logger.info('Guest did not attend, skipping post-event email', {
					guestId: guest.id,
				})
				return
			}

			const templateBody = (communication.rawBody ||
				template.rawBody ||
				{}) as JSONContent
			const maily = new Maily(templateBody)
			const startDate = toZonedTime(event.startDate, event.timezone)
			const endDate = toZonedTime(event.endDate, event.timezone)
			maily.setVariableValues({
				firstName: guest.contact.firstName,
				lastName: guest.contact.lastName,
				eventName: event.title,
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
				subject: communication.subject || template.subject || undefined,
				text: renderedText,
				html: renderedHtml,
				previewText:
					communication.previewText || template.previewText || undefined,
				accountId: event.client.defaultEmailAccount.accountId,
			})

			if ('error' in response) {
				await prisma.event.update({
					where: {id: event.id},
					data: {campaignSentAt: null},
				})
				throw new Error(
					`email-engine sendEmail() responded with an error: ${response.error}`,
				)
			}
			const result = await saveEmailToDbTask.triggerAndWait({
				messageId: response.messageId,
				accountId: event.client.defaultEmailAccount.accountId,
				userId: user.id,
			})
			if (!result.ok || !result.output) {
				throw new Error(
					`child task save-email-to-db failed, result: ${JSON.stringify(result)}`,
				)
			}

			await prisma.communication.update({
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
		} catch (error) {
			const appSignalUid = `send-email-${new Date().getTime()}-${Math.random().toString(36).substring(2)}`
			setAppsignalError({
				uid: appSignalUid,
				message: 'send-email task error',
				category: 'trigger.dev/email',
				error,
				taskId: 'send-email',
				payload: {guestId, eventId, communicationId, userId},
			})
			logger.error('Error:', {error, appSignalUid})
		}
	},
})
