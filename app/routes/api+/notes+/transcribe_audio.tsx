import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z, type ZodLiteral} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {DeepgramSupportedLanguageCodes} from '~/utils/media/speech-to-text/deepgram'
import {transcribeAudioBuffer as deepgramTranscribeAudioBuffer} from '~/utils/media/speech-to-text/deepgram.server'
import {transcribeAudioBuffer as openaiTranscribeAudioBuffer} from '~/utils/media/speech-to-text/openai-whisper.server'
import {getData} from '~/utils/web-http/response.server'

export const TranscribeAudioServices = ['deepgram', 'openai'] as const
export type TranscriptionAudioQuality = 'good' | 'average' | 'poor' | 'unknown'
export interface TranscriptionResult {
	transcript: string | null
	audioQuality: TranscriptionAudioQuality
}

export const TranscribeAudioActionSchema = z.object({
	audioBase64: z.string(),
	service: z
		.union(
			TranscribeAudioServices.map(service => z.literal(service)) as [
				ZodLiteral<string>,
				ZodLiteral<string>,
				...ZodLiteral<string>[],
			],
		)
		.optional()
		.default('deepgram'),
	language: z
		.union(
			DeepgramSupportedLanguageCodes.map(lang => z.literal(lang)) as [
				ZodLiteral<string>,
				ZodLiteral<string>,
				...ZodLiteral<string>[],
			],
		)
		.optional()
		.default('fr'),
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

		const {audioBase64, service, language} = submission.value
		const audioBuffer = Buffer.from(audioBase64.split(',')[1], 'base64')

		let result: TranscriptionResult = {
			transcript: null,
			audioQuality: 'unknown',
		}
		switch (service) {
			case 'deepgram':
				result = await deepgramTranscribeAudioBuffer(audioBuffer, language)
				break
			case 'openai':
				result = await openaiTranscribeAudioBuffer(audioBuffer)
				break
		}

		const {transcript, audioQuality} = result
		if (!transcript) throw new Error('Generated transcription is empty')

		return await getData({
			status: 'success',
			result: submission.reply(),
			transcript,
			audioQuality,
		})
	} catch (error) {
		console.error({error})
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			statusCode: 400,
			transcript: '',
			toast: {
				hidden: true,
			},
		})
	}
}
