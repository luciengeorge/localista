import {parseWithZod} from '@conform-to/zod'
import {Channel, TemplateType} from '@prisma/client'
import {data, redirect, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms.server'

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

export async function action({request}: ActionFunctionArgs) {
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
	const eventTemplateFormPath = `/events/${templateData.eventId}/templates/${templateData.channel.toLowerCase()}`
	switch (templateData.intent) {
		case TemplateSelectionFormSchema.shape.intent.Values.skip:
			return redirect(eventTemplateFormPath)
		case TemplateSelectionFormSchema.shape.intent.Values.save:
			return redirect(eventTemplateFormPath)
		default:
			throw await redirectWithToast(eventTemplateFormPath, {
				title: 'Error',
				description: 'Invalid request',
				status: 'error',
			})
	}
}
