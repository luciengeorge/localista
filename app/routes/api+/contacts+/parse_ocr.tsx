import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {parseOCRText} from '~/utils/anthropic.server'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const ParseOCRSchema = z.object({
	rawText: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ParseOCRSchema})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			result: submission.reply(),
		})
	}

	const {rawText} = submission.value

	const parsedJSON = await parseOCRText(rawText)

	if (parsedJSON) {
		return await getData({status: 'success', parsedJSON})
	} else {
		return await getData({status: 'error', statusCode: 400})
	}
}
