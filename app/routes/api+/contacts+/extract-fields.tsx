import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {request as parseText} from '~/utils/anthropic/requests/extract-fields-from-text.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'

const ExtractFieldsSchema = z.object({
	text: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ExtractFieldsSchema})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			matches: [],
			result: submission.reply(),
		})
	}

	const {text} = submission.value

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
