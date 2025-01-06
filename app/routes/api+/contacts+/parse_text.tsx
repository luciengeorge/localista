import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {parseOCRText} from '~/utils/anthropic.server'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const ParseTextActionSchema = z.object({
	text: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ParseTextActionSchema})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			matches: [],
			result: submission.reply(),
		})
	}

	const {text} = submission.value

	const data = await parseOCRText(text)

	if (data) {
		return await getData({
			status: 'success',
			result: submission.reply(),
			matches: data.matches,
			textQuality: data.textQuality,
		})
	} else {
		return await getData({
			status: 'error',
			statusCode: 400,
			result: submission.reply(),
			matches: [],
			textQuality: 'bad',
		})
	}
}
