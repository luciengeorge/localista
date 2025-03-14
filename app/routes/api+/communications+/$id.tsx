import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import DomPurify from 'isomorphic-dompurify'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {computeSendAt} from '~/utils/events/campaigns/campaigns.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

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

	const email = communication.messageId
		? await prisma.email.findUnique({
				where: {
					id: communication.messageId,
				},
				select: {sentAt: true, id: true},
			})
		: null

	const sendAt = await computeSendAt({
		communicationId: communication.id,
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
			const rawBody = JSON.parse(data.rawBody)
			const body = DomPurify.sanitize(data.body.trim().replace(/\n/g, ''), {
				ADD_ATTR: ['target'],
			})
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
	return data({status: 'success', result: submission.value} as const, {
		status: 200,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Communication updated',
			description: 'The communication has been updated',
		}),
	})
}
