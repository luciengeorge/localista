import {parseWithZod} from '@conform-to/zod'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'

export const CustomFieldIdSchema = z.object({
	id: z.string(),
})

export const GuestViewSchema = z.object({
	name: z.string(),
	customFields: z.array(CustomFieldIdSchema),
})

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: GuestViewSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{status: submission.status === 'error' ? 400 : 200},
		)
	}
	return data({status: 'success', result: submission.value} as const)
}
