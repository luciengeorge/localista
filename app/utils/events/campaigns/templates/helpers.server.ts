import {parseWithZod} from '@conform-to/zod'
import {TZDate} from '@date-fns/tz'
import {add, isBefore, sub} from 'date-fns'
import DomPurify from 'isomorphic-dompurify'
import {z} from 'zod'
import {
	type Event,
	Reference,
	Relativeness,
	type Template,
	TemplateType,
	TimeRelation,
} from '~/prisma/client'
import {prisma} from '../../../data/db.server'
import {TemplateFormSchema} from './schemas'

export function calculateTemplateSendAt({
	template,
	event,
}: {
	template: Pick<
		Template,
		'type' | 'sendAt' | 'days' | 'timeRelation' | 'reference' | 'relativeness'
	>
	event: Pick<Event, 'id' | 'timezone' | 'startDate' | 'endDate'> & {
		templates: Pick<
			Template,
			'type' | 'sendAt' | 'days' | 'timeRelation' | 'reference' | 'relativeness'
		>[]
	}
}) {
	if (template.relativeness === Relativeness.NOW) {
		return new Date()
	}
	if (template.relativeness === Relativeness.ON) {
		return template.sendAt
	}

	if (template.relativeness === Relativeness.IN) {
		if (
			template.type === TemplateType.INVITATION &&
			template.reference === Reference.EVENT_START
		) {
			return template.timeRelation === TimeRelation.AFTER
				? add(event.startDate, {days: template.days ?? 0})
				: sub(event.startDate, {days: template.days ?? 0})
		}
		if (
			template.type === TemplateType.INVITATION &&
			template.reference === Reference.EVENT_END
		) {
			return template.timeRelation === TimeRelation.AFTER
				? add(event.endDate, {days: template.days ?? 0})
				: sub(event.endDate, {days: template.days ?? 0})
		}
		if (
			template.type === TemplateType.FOLLOW_UP &&
			template.reference === Reference.INVITATION_EMAIL
		) {
			const invitationTemplate = event.templates.find(
				t => t.type === TemplateType.INVITATION,
			)
			if (!invitationTemplate) {
				return null
			}
			return calculateTemplateSendAt({template: invitationTemplate, event})
		}
	}
	return null
}

export async function parseEmailTemplateData(
	formData: FormData,
	event: Pick<Event, 'id' | 'timezone' | 'startDate' | 'endDate'> & {
		templates: Pick<
			Template,
			'type' | 'sendAt' | 'days' | 'timeRelation' | 'reference' | 'relativeness'
		>[]
	},
) {
	return await parseWithZod(formData, {
		schema: TemplateFormSchema.transform(async (data, ctx) => {
			if (data.relativeness === Relativeness.ON && !data.sendAt) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'A date must be selected',
					path: ['sendAt'],
				})
				return z.NEVER
			}
			if (
				data.relativeness === Relativeness.ON &&
				data.sendAt &&
				isBefore(data.sendAt, new Date())
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Date cannot be in the past',
					path: ['sendAt'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.days) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Days is required',
					path: ['days'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.timeRelation) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Time relation is required',
					path: ['timeRelation'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.reference) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Reference is required',
					path: ['reference'],
				})
				return z.NEVER
			}

			if (
				(data.reference === Reference.INVITATION_EMAIL &&
					data.type === TemplateType.INVITATION) ||
				(data.reference === Reference.FOLLOW_UP_EMAIL &&
					data.type === TemplateType.FOLLOW_UP)
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Template cannot reference itself',
					path: ['reference'],
				})
				return z.NEVER
			}
			if (
				data.reference === Reference.FOLLOW_UP_EMAIL &&
				data.type === TemplateType.INVITATION
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invitation template cannot reference follow up template',
					path: ['reference'],
				})
				return z.NEVER
			}
			const existingInvitationTemplate = event.templates.find(
				t => t.type === TemplateType.INVITATION,
			)
			if (
				data.reference === Reference.INVITATION_EMAIL &&
				!existingInvitationTemplate
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invitation template is required',
					path: ['reference'],
				})
				return z.NEVER
			}
			const existingFollowUpTemplate = event.templates.find(
				t => t.type === TemplateType.FOLLOW_UP,
			)
			if (
				data.reference === Reference.FOLLOW_UP_EMAIL &&
				!existingFollowUpTemplate
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Follow up template is required',
					path: ['reference'],
				})
				return z.NEVER
			}

			if (data.type === TemplateType.POST_EVENT) {
				if (
					data.relativeness === Relativeness.NOW &&
					isBefore(new Date(), event.endDate)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}

				if (
					data.relativeness === Relativeness.ON &&
					data.sendAt &&
					isBefore(data.sendAt, event.endDate)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}
				if (
					data.relativeness === Relativeness.IN &&
					data.timeRelation === TimeRelation.BEFORE &&
					(data.reference === Reference.EVENT_START ||
						data.reference === Reference.EVENT_END)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}

				if (
					data.relativeness === Relativeness.IN &&
					data.timeRelation === TimeRelation.AFTER &&
					data.reference === Reference.EVENT_START
				) {
					const scheduledAt = add(event.startDate, {days: data.days})
					if (isBefore(scheduledAt, event.endDate)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
				}

				if (
					data.relativeness === Relativeness.IN &&
					data.reference === Reference.INVITATION_EMAIL
				) {
					const existingInvitationTemplate = event.templates.find(
						t => t.type === TemplateType.INVITATION,
					)
					if (!existingInvitationTemplate) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: 'Invitation template is required',
							path: ['reference'],
						})
						return z.NEVER
					}
					const invitationSendAt = calculateTemplateSendAt({
						template: existingInvitationTemplate,
						event,
					})
					if (
						data.timeRelation === TimeRelation.AFTER &&
						invitationSendAt &&
						isBefore(
							add(invitationSendAt, {days: data.days ?? 0}),
							event.endDate,
						)
					) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
					if (
						data.timeRelation === TimeRelation.BEFORE &&
						invitationSendAt &&
						isBefore(
							sub(invitationSendAt, {days: data.days ?? 0}),
							event.endDate,
						)
					) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
				}

				if (
					data.relativeness === Relativeness.IN &&
					data.reference === Reference.FOLLOW_UP_EMAIL
				) {
					const existingInvitationTemplate = event.templates.find(
						t => t.type === TemplateType.FOLLOW_UP,
					)
					if (!existingInvitationTemplate) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: 'Follow up template is required',
							path: ['reference'],
						})
						return z.NEVER
					}
					const followupSendAt = calculateTemplateSendAt({
						template: existingInvitationTemplate,
						event,
					})
					if (
						data.timeRelation === TimeRelation.AFTER &&
						followupSendAt &&
						isBefore(add(followupSendAt, {days: data.days ?? 0}), event.endDate)
					) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
					if (
						data.timeRelation === TimeRelation.BEFORE &&
						followupSendAt &&
						isBefore(sub(followupSendAt, {days: data.days ?? 0}), event.endDate)
					) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
				}
			}

			const existingTemplate =
				data.type === TemplateType.BLAST
					? await prisma.template.findUnique({
							where: {
								id: data.id || '__new_template__',
							},
							select: {id: true, blastSentAt: true},
						})
					: await prisma.template.findFirst({
							where: {
								eventId: event.id,
								channel: data.channel,
								type: data.type,
							},
							select: {id: true, blastSentAt: true},
						})

			if (data.type === TemplateType.BLAST && existingTemplate?.blastSentAt) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Template already sent',
					path: [''],
				})
				return z.NEVER
			}

			const rawBody = data.rawBody ? JSON.parse(data.rawBody) : undefined
			const body = DomPurify.sanitize(data.body.trim().replace(/\n/g, ''), {
				ADD_ATTR: ['target'],
			})

			const sendAtTz = data.sendAt
				? new TZDate(data.sendAt, event.timezone)
				: null
			const sendAtUtc = sendAtTz ? new Date(sendAtTz.toUTCString()) : null
			const scheduleData =
				data.relativeness === Relativeness.NOW
					? {
							relativeness: data.relativeness,
							timeRelation: null,
							days: null,
							reference: null,
							sendAt: null,
						}
					: data.relativeness == Relativeness.ON
						? {
								relativeness: data.relativeness,
								sendAt: sendAtUtc,
								reference: null,
								days: null,
								timeRelation: null,
							}
						: {
								relativeness: data.relativeness,
								timeRelation: data.timeRelation,
								days: data.days,
								reference: data.reference,
								sendAt: null,
							}
			return {
				...data,
				id: existingTemplate?.id,
				body,
				rawBody: {...rawBody, html: body},
				...scheduleData,
				guestIds: data.guestIds?.map(id => id.id) ?? [],
			}
		}),
		async: true,
	})
}
