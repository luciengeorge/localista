import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Reference, Relativeness, TemplateType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {computeSendAt} from '~/utils/campaign.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export const CommunicationSchema = z.object({
	body: z.string(),
	rawBody: z.string(),
	subject: z.string(),
	previewText: z.string(),
})

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const communicationId = params.id
	invariantResponse(communicationId, 'Communication ID is required', {
		status: 400,
	})

	const communication = await prisma.communication.findUnique({
		where: {id: communicationId},
		select: {
			id: true,
			messageId: true,
			template: {
				select: {
					type: true,
					relativeness: true,
					timeRelation: true,
					reference: true,
					days: true,
					sendAt: true,
				},
			},
			guest: {
				select: {
					event: {
						select: {
							id: true,
							startDate: true,
							endDate: true,
						},
					},
					communications: {
						select: {
							id: true,
							messageId: true,
							template: {
								select: {
									type: true,
								},
							},
						},
					},
				},
			},
		},
	})
	invariantResponse(communication, 'Communication not found', {status: 404})

	const template = communication.template
	const invitationCommunication =
		communication.template.type !== TemplateType.INVITATION &&
		communication.template.relativeness === Relativeness.IN &&
		communication.template.reference === Reference.INVITATION_EMAIL
			? communication.guest.communications.find(
					c => c.template.type === TemplateType.INVITATION,
				)
			: undefined

	const followUpCommunication =
		communication.template.type !== TemplateType.INVITATION &&
		communication.template.relativeness === Relativeness.IN &&
		communication.template.reference === Reference.FOLLOW_UP_EMAIL
			? communication.guest.communications.find(
					c => c.template.type === TemplateType.FOLLOW_UP,
				)
			: undefined

	const email = communication.messageId
		? await prisma.email.findUnique({
				where: {
					id: communication.messageId,
				},
				select: {sentAt: true, id: true},
			})
		: null

	const sendAt = await computeSendAt({
		template,
		event: communication.guest.event,
		invitationCommunication,
		followUpCommunication,
	})

	return {communication: {...communication, sendAt}, email}
}
export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const communicationId = params.id
	invariantResponse(communicationId, 'Communication ID is required', {
		status: 400,
	})

	const submission = parseWithZod(formData, {
		schema: CommunicationSchema.transform((data, ctx) => {
			const rawBody = data.rawBody ? JSON.parse(data.rawBody) : undefined
			const body = data.body?.trim().replace(/\n/g, '')
			return {
				...data,
				body,
				rawBody: {...rawBody, html: body},
			}
		}),
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {body, rawBody, subject, previewText} = submission.value
	await prisma.communication.update({
		where: {id: communicationId},
		data: {
			body,
			rawBody,
			subject,
			previewText,
		},
	})
	return data({status: 'success', result: submission.reply()} as const, {
		status: 200,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Communication updated',
			description: 'The communication has been updated',
		}),
	})
}

export default function Communication() {
	return null
}
