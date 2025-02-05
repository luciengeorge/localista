import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Maily, type JSONContent} from '@maily-to/render'
import {Channel, ReviewStatus, TemplateType} from '@prisma/client'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {camelCase} from 'change-case'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import * as QrCode from 'qrcode'
import {type ReactElement} from 'react'
import {QrCode as QrCodeComponent} from '~/components/emails/qr_code'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine/helpers.server'
import {createCalendarEvent} from '~/utils/event.server'
import {formatAddress} from '~/utils/event_address'
import {validatePostRequest} from '~/utils/forms.server'
import {ReviewGuestSchema} from '~/utils/guests/schemas'
import {getEventPublicUrl} from '~/utils/misc'
export async function action({request, params}: ActionFunctionArgs) {
	const {id: guestId} = params
	invariantResponse(guestId, 'Guest ID is required', {status: 400})

	const {user} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {
		schema: ReviewGuestSchema,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {reviewStatus} = submission.value
	try {
		const guest = await prisma.guest.update({
			where: {id: guestId},
			data: {
				reviewStatus:
					reviewStatus === 'approved'
						? ReviewStatus.APPROVED
						: ReviewStatus.REJECTED,
				reviewedAt: new Date(),
				reviewedById: user.id,
			},
			select: {
				id: true,
				token: true,
				contact: {
					select: {
						email: true,
						firstName: true,
						lastName: true,
						contactCustomFields: {
							select: {
								data: true,
								customField: {
									select: {
										id: true,
										defaultData: true,
										datatype: true,
										name: true,
									},
								},
							},
						},
					},
				},
				event: {
					select: {
						id: true,
						title: true,
						description: true,
						startDate: true,
						endDate: true,
						timezone: true,
						externalLandingPageUrl: true,
						user: {
							select: {
								firstName: true,
								lastName: true,
								email: true,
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
								latitude: true,
								longitude: true,
							},
						},
						client: {
							select: {
								id: true,
								slug: true,
								defaultEmailAccount: {
									select: {
										accountId: true,
										email: true,
										user: {
											select: {
												firstName: true,
												lastName: true,
											},
										},
									},
								},
							},
						},
					},
				},
			},
		})

		const event = guest.event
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
		const client = event.client
		if (client.defaultEmailAccount?.email) {
			const template = await prisma.template.findUnique({
				where: {
					eventId_type_channel: {
						eventId: event.id,
						type:
							reviewStatus === 'approved'
								? TemplateType.APPROVED
								: TemplateType.REJECTED,
						channel: Channel.EMAIL,
					},
				},
				select: {
					id: true,
					body: true,
					rawBody: true,
					subject: true,
					previewText: true,
				},
			})
			if (template) {
				const communication = await prisma.communication.create({
					data: {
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
				const name = `${client.defaultEmailAccount.user.firstName} ${client.defaultEmailAccount.user.lastName}`
				const response = await sendEmail({
					to: {
						name: `${guest.contact.firstName} ${guest.contact.lastName || ''}`.trim(),
						address: guest.contact.email,
					},
					from: {
						name,
						address: client.defaultEmailAccount.email,
					},
					subject,
					text: renderedText,
					html: renderedHtml,
					previewText,
					accountId: client.defaultEmailAccount.accountId,
					headers: {
						'X-Communication-ID': communication.id,
					},
					attachments:
						reviewStatus === 'approved'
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
				if ('error' in response) {
					return data({status: 'error', result: response.error} as const, {
						headers: await createToastHeaders({
							title: 'Error sending email',
							description:
								'Please try again later or contact support if the problem persists.',
						}),
					})
				}

				await prisma.communication.update({
					where: {id: communication.id},
					data: {
						messageId: response.messageId,
						body: renderedHtml,
						rawBody,
						subject,
						previewText,
					},
				})
			}
		}

		return data({status: 'success', result: submission.value} as const, {
			status: 200,
		})
	} catch (error) {
		console.error(error)
		return data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: [
						`Error ${reviewStatus === 'approved' ? 'approving' : 'rejecting'} guest`,
					],
				}),
			} as const,
			{status: 500},
		)
	}
}
