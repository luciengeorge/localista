import {parseWithZod} from '@conform-to/zod'
import {TZDate} from '@date-fns/tz'
import {
	type Event,
	Reference,
	Relativeness,
	type Template,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {add, isBefore} from 'date-fns'
import {z} from 'zod'
import {prisma} from '../db.server'
import {TemplateFormSchema} from './schemas'

export async function parseFormSubmission(
	formData: FormData,
	event: Pick<Event, 'id' | 'timezone' | 'startDate' | 'endDate'> & {
		templates: Pick<Template, 'type'>[]
	},
) {
	return await parseWithZod(formData, {
		schema: TemplateFormSchema.transform(async (data, ctx) => {
			if (data.relativeness === Relativeness.ON && !data.sendAt) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Send at is required',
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
					message: 'Send at cannot be in the past',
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
			}

			const existingTemplate = await prisma.template.findUnique({
				where: {
					eventId_type_channel: {
						eventId: event.id,
						channel: data.channel,
						type: data.type,
					},
				},
				select: {id: true},
			})

			const rawBody = data.rawBody ? JSON.parse(data.rawBody) : undefined
			const body = data.body?.trim().replace(/\n/g, '')
			const sendAtTz = data.sendAt
				? new TZDate(data.sendAt, event.timezone)
				: null
			const sendAtUtc = sendAtTz ? new Date(sendAtTz.toUTCString()) : null
			return {
				...data,
				id: existingTemplate?.id,
				sendAt: sendAtUtc,
				body,
				rawBody: {...rawBody, html: body},
			}
		}),
		async: true,
	})
}
