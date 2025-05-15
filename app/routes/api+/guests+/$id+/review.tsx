import {upsertCommunicationTask} from '@/tasks/upsert-communication-task'
import {requireUser} from '@/utils/auth/auth.server'
import {sendWaitlistAutomatedEmail} from '@/utils/communication/emails/helpers.server'
import {CAMPAIGN_TEMPLATES} from '@/utils/communication/emails/schemas'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {ReviewGuestSchema} from '@/utils/guests/schemas'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {Channel, ReviewStatus, TemplateType} from '~/prisma/client'
import type {Route} from './+types/review'

export async function action({request, params}: Route.ActionArgs) {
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
				reviewStatus: true,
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
						waitlistEnabledAt: true,
						user: {
							select: {
								firstName: true,
								lastName: true,
								email: true,
							},
						},
						templates: {
							select: {
								id: true,
							},
							where: {
								type: {
									in: CAMPAIGN_TEMPLATES,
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
		const template = await prisma.template.findFirst({
			where: {
				eventId: event.id,
				type:
					reviewStatus === 'approved'
						? TemplateType.APPROVED
						: TemplateType.REJECTED,
				channel: Channel.EMAIL,
			},
			select: {
				id: true,
				body: true,
				rawBody: true,
				subject: true,
				previewText: true,
				type: true,
				emailAccount: {
					select: {
						id: true,
						email: true,
						accountId: true,
						user: {
							select: {
								firstName: true,
								lastName: true,
							},
						},
					},
				},
			},
		})
		if (template && !!event.waitlistEnabledAt) {
			const {
				response,
				rawBody,
				renderedHtml,
				subject,
				previewText,
				communicationId,
			} = await sendWaitlistAutomatedEmail({
				template,
				event,
				guest,
			})
			if (response && 'error' in response) {
				return data({status: 'error', result: response.error} as const, {
					headers: await createToastHeaders({
						title: 'Error sending email',
						description:
							'Please try again later or contact support if the problem persists.',
					}),
				})
			} else if (response && 'messageId' in response) {
				await prisma.communication.update({
					where: {id: communicationId},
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

		if (
			event.templates.length > 0 &&
			(!event.waitlistEnabledAt ||
				(event.waitlistEnabledAt &&
					guest.reviewStatus === ReviewStatus.APPROVED))
		) {
			void upsertCommunicationTask.batchTrigger(
				event.templates.map(template => ({
					payload: {
						guestId: guest.id,
						templateId: template.id,
					},
				})),
			)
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
