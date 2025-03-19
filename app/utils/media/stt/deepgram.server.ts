import {createClient} from '@deepgram/sdk'
import {z} from 'zod'
import type {
	TranscriptionAudioQuality,
	TranscriptionResult,
} from '~/routes/api+/notes+/transcribe_audio'
import {
	sendAppsignalError,
	setAppsignalError,
} from '../../analytics/appsignal.server'
import {DeepgramSupportedLanguageCodes} from './deepgram'

const DeepgramSTTResponseSchema = z.object({
	results: z.object({
		channels: z.array(
			z.object({
				alternatives: z.array(
					z.object({
						transcript: z.string(),
						confidence: z.number().min(0).max(1),
						words: z.array(
							z.object({
								word: z.string(),
								start: z.number(),
								end: z.number(),
								confidence: z.number().min(0).max(1),
								punctuated_word: z.string(),
							}),
						),
					}),
				),
			}),
		),
	}),
})

export async function transcribeAudioBuffer(
	audioBuffer: Buffer,
	language: string,
): Promise<TranscriptionResult> {
	try {
		if (!DeepgramSupportedLanguageCodes.includes(language))
			throw new Error('Unsupported language code provided')

		const deepgram = createClient(process.env.DEEPGRAM_API_KEY)

		const {result, error} = await deepgram.listen.prerecorded.transcribeFile(
			audioBuffer,
			{
				model: 'nova-2',
				language,
				punctuate: true,
			},
		)
		if (error) throw error

		const resultData = DeepgramSTTResponseSchema.parse(result)
		const alternative = resultData.results.channels[0].alternatives[0]
		const transcript = alternative.transcript
		const words = alternative.words
		const wordCount = words.length
		const qualityPercentage =
			wordCount > 0 ? Math.round(alternative.confidence * 100) : undefined
		let audioQuality: TranscriptionAudioQuality = 'unknown'
		if (qualityPercentage) {
			audioQuality =
				qualityPercentage > 90
					? 'good'
					: qualityPercentage > 60
						? 'average'
						: 'poor'
		}

		if (!transcript) {
			sendAppsignalError(new Error('Transcript is empty'), {
				result,
				error,
			})
		}
		return {transcript, audioQuality}
	} catch (error) {
		setAppsignalError(error)
		throw error
	}
}
