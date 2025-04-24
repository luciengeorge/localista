import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel, TemplateType} from '@prisma/client'
import {data, redirect} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {
	channelKey,
	eventIdKey,
	skippedKey,
	templateSessionStorage,
	typeKey,
} from '~/utils/cookies/template.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import type {Route} from './+types/select'

export const TemplateSelectionFormSchema = z.object({
	templateId: z.string(),
	type: z.nativeEnum(TemplateType),
	channel: z.nativeEnum(Channel),
	eventId: z.string(),
	intent: z.enum(['skip', 'save']),
})

export async function loader() {
	return redirect('/')
}

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {
		schema: TemplateSelectionFormSchema,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const templateData = submission.value
	const referrer = getReferrerRoute(request)
	const templateSession = await templateSessionStorage.getSession(
		request.headers.get('cookie'),
	)
	switch (templateData.intent) {
		case TemplateSelectionFormSchema.shape.intent.Values.save: {
			const template = await prisma.template.findUnique({
				where: {
					id: templateData.templateId,
				},
				select: {
					id: true,
					body: true,
					rawBody: true,
					channel: true,
					type: true,
					eventId: true,
				},
			})
			invariantResponse(template, 'Bad request', {status: 400})

			await prisma.template.create({
				data: {
					eventId: templateData.eventId,
					channel: templateData.channel,
					type: templateData.type,
					body: template.body,
					rawBody: template.rawBody ?? undefined,
				},
			})
			break
		}
		case TemplateSelectionFormSchema.shape.intent.Values.skip:
			templateSession.set(skippedKey, true)
			templateSession.set(eventIdKey, templateData.eventId)
			templateSession.set(channelKey, templateData.channel)
			templateSession.set(typeKey, templateData.type)
			break
		default:
			throw await redirectWithToast(safeRedirect(referrer), {
				title: 'Error',
				description: 'Invalid request',
				status: 'error',
			})
	}

	return redirect(safeRedirect(referrer), {
		headers: {
			'set-cookie': await templateSessionStorage.commitSession(templateSession),
		},
	})
}
