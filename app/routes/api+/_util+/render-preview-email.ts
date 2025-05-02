import {parseWithZod} from '@conform-to/zod'
import {Maily} from '@maily-to/render'
import {data} from 'react-router'
import {z} from 'zod'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {Route} from './+types/render-preview-email'

const RenderPreviewEmailSchema = z.object({
	rawBody: z.string(),
	variables: z
		.string()
		.transform(s => JSON.parse(s))
		.optional(),
})

export async function action({request}: Route.ActionArgs) {
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: RenderPreviewEmailSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', error: submission.error} as const, {
			status: 400,
		})
	}

	const {rawBody, variables} = submission.value

	try {
		const maily = new Maily(JSON.parse(rawBody))
		if (variables) maily.setVariableValues(variables)
		const previewHtml = await maily.render()
		return data({status: 'success', previewHtml} as const)
	} catch (err) {
		console.error('Error rendering email preview:', err)
		return data(
			{status: 'error', error: 'Render failed', detail: String(err)} as const,
			{status: 500},
		)
	}
}
