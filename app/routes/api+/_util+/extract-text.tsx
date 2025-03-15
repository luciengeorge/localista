import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {extractTextFromBase64Image} from '~/utils/media/optical-character-recognition/mistral.server'
import {getData} from '~/utils/web-http/response.server'

const ExtractTextSchema = z.object({
	base64ImageString: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	try {
		await requireUser(request)
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {schema: ExtractTextSchema})

		if (submission.status !== 'success') {
			return getData({
				status: 'error',
				matches: [],
				result: submission.reply(),
			})
		}

		const {base64ImageString} = submission.value
		const text = await extractTextFromBase64Image(base64ImageString)

		return await getData({
			status: 'success',
			result: submission.reply(),
			text,
		})
	} catch (err) {
		return await getData({
			status: 'error',
			statusCode: 400,
			text: null,
		})
	}
}
