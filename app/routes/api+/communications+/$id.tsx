import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export const CommunicationSchema = z.object({
	body: z.string(),
	rawBody: z.string(),
	subject: z.string(),
	previewText: z.string(),
})

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)
	const communicationId = params.id
	invariantResponse(communicationId, 'Communication ID is required', {
		status: 400,
	})

	const communication = await prisma.communication.findUnique({
		where: {id: communicationId},
		select: {
			id: true,
			guest: {
				select: {
					eventId: true,
				},
			},
		},
	})
	invariantResponse(communication, 'Communication not found', {status: 404})

	return redirect(`/events/${communication.guest.eventId}/campaign`)
})
export const action = defineAction(async ({request, params}) => {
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
})

export default function Communication() {
	return null
}
