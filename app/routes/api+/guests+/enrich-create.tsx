import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {REQUEST as extractEnrichementPreReqsFromText} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {setAppsignalError} from '~/utils/appsignal.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'
export const EnrichCreateSchema = z.object({
	text: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	try {
		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {schema: EnrichCreateSchema})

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
		const enrichmentData = await extractEnrichementPreReqsFromText(text)
		if (!enrichmentData)
			throw new Error('Error extracting enrichment pre reqs from text')

		// TODO enrich text data and creat guest profile (and contact if needed)

		return await getData({
			status: 'success',
			result: submission.reply(),
			guestId: 'testId',
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				description: `Error enriching guest profile`,
			},
		})
	}
}
