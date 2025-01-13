import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'
import {extractTextFromBase64Audio} from '~/utils/google_speech_to_text_ai.server'
import {getData} from '~/utils/response.server'

const TranscribeAudioActionSchema = z.object({
	base64WavString: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	try {
		await requireUser(request)
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {
			schema: TranscribeAudioActionSchema,
		})

		if (submission.status !== 'success') {
			return getData({
				status: 'error',
				matches: [],
				result: submission.reply(),
			})
		}

		const {base64WavString} = submission.value

		const transcription = await extractTextFromBase64Audio(base64WavString)

		if (transcription) {
			return await getData({
				status: 'success',
				result: submission.reply(),
				transcription: transcription,
			})
		} else {
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				transcription: '',
			})
		}
	} catch (error) {
		console.log(error)
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			statusCode: 400,
			transcription: '',
		})
	}
}
