import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'
import {transcribeAudioBuffer as deepgramTranscribeAudioBuffer} from '~/utils/speech-to-text/deepgram.server'

export type TranscriptionAudioQuality = 'good' | 'average' | 'poor' | 'unknown'
export interface TranscriptionResult {
	transcription: string | null
	audioQuality: TranscriptionAudioQuality
}

const TranscribeAudioActionSchema = z.object({
	audioBase64: z.string(),
	service: z
		.union([z.literal('deepgram'), z.literal('mistral'), z.literal('openai')])
		.optional()
		.default('deepgram'),
})

export async function action({request}: ActionFunctionArgs) {
	try {
		await requireUser(request)
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {
			schema: TranscribeAudioActionSchema,
		})

		if (submission.status !== 'success') {
			console.log(submission.reply())
			return getData({
				status: 'error',
				matches: [],
				result: submission.reply(),
			})
		}

		const {audioBase64, service} = submission.value
		const audioBuffer = Buffer.from(audioBase64.split(',')[0], 'base64')

		let result: TranscriptionResult = {
			transcription: null,
			audioQuality: 'unknown',
		}
		switch (service) {
			case 'deepgram':
				result = await deepgramTranscribeAudioBuffer(audioBuffer)
				break
			// TODO
			// case 'mistral':
			//   result = await deepgramTranscribeAudioBuffer(cloudflareAudioUrl)
			//   break;
			// case 'openai':
			//   result = await deepgramTranscribeAudioBuffer(cloudflareAudioUrl)
			//   break;
		}

		const {transcription, audioQuality} = result
		if (!transcription) throw new Error('Generated transcription is empty')

		return await getData({
			status: 'success',
			result: submission.reply(),
			transcription,
			audioQuality,
		})
	} catch (error) {
		console.error({error})
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			statusCode: 400,
			transcription: '',
		})
	}
}
