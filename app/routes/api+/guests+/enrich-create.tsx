import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

export const EnrichCreateSchema = z.object({
	text: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {schema: EnrichCreateSchema})

	if (submission.status !== 'success') {
		return await getData({
			status: 'error',
			result: submission.reply(),
			toast: {
				description: `Error enriching guest profile`,
			},
		})
	}

	const {text} = submission.value

	// TODO enrich text data and creat guest profile (and contact if needed)

	return await getData({
		status: 'success',
		result: submission.reply(),
		guestId: 'testId',
	})
}
