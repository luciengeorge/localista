import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {parseText} from '~/utils/anthropic.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {extractTextFromBase64Image} from '~/utils/google_document_ai.server'
import {getData} from '~/utils/response.server'

const ParseTextActionSchema = z.object({
	base64ImageString: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ParseTextActionSchema})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			matches: [],
			result: submission.reply(),
		})
	}

	const {base64ImageString} = submission.value

	const text = await extractTextFromBase64Image(base64ImageString)

	let data = null
	if (text) {
		const customFields = (
			await prisma.customField.findMany({
				where: {clientId},
				select: {id: true, name: true, datatype: true},
			})
		).map(cf => ({id: cf.id, fieldName: cf.name, dataType: cf.datatype}))

		data = await parseText(text, customFields)
	}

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
