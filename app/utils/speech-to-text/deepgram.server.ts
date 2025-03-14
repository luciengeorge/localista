import {createClient} from '@deepgram/sdk'
import {z} from 'zod'
import type {
	TranscriptionAudioQuality,
	TranscriptionResult,
} from '~/routes/api+/notes+/transcribe_audio'
import {setAppsignalError} from '../appsignal.server'

export const DeepgramSupportedLanguageCodes: string[] = [
	'bg', // Bulgarian
	'ca', // Catalan
	'zh', // Chinese (Mandarin)
	'cs', // Czech
	'da', // Danish
	'nl', // Dutch
	'en', // English
	'et', // Estonian
	'fi', // Finnish
	'fr', // French
	'de', // German
	'el', // Greek
	'hi', // Hindi
	'hu', // Hungarian
	'id', // Indonesian
	'it', // Italian
	'ja', // Japanese
	'ko', // Korean
	'lv', // Latvian
	'lt', // Lithuanian
	'ms', // Malay
	'no', // Norwegian
	'pl', // Polish
	'pt', // Portuguese
	'ro', // Romanian
	'ru', // Russian
	'sk', // Slovak
	'es', // Spanish
	'sv', // Swedish
	'th', // Thai
	'tr', // Turkish
	'uk', // Ukrainian
	'vi', // Vietnamese
] as const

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

		console.log({result: JSON.stringify(result)})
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

		return {transcript, audioQuality}
	} catch (error) {
		console.error('Error during deepgram transcription:', error)
		setAppsignalError(error)
		throw error
	}
}
