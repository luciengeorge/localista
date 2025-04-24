import {createClient} from '@deepgram/sdk'
import {type z} from 'zod'
import {
	sendAppsignalError,
	setAppsignalError,
} from '../../analytics/appsignal.server'
import {getAudioQuality} from './helpers.server'
import {type DeepgramSupportedLanguageCodes} from './schemas'

export async function transcribeAudioBuffer(
	audioBuffer: Buffer,
	language: z.infer<typeof DeepgramSupportedLanguageCodes>,
) {
	try {
		const deepgram = createClient(process.env.DEEPGRAM_API_KEY)

		const {result, error} = await deepgram.listen.prerecorded.transcribeFile(
			audioBuffer,
			{
				model: 'nova-2',
				language,
				punctuate: true,
				paragraphs: true,
				smart_format: true,
			},
		)
		if (error) throw error
		const alternative = result.results.channels[0]?.alternatives[0]
		const transcript = alternative?.transcript
		const words = alternative?.words
		const paragraphs = alternative?.paragraphs
		const wordCount = words?.length
		const qualityPercentage =
			wordCount && alternative?.confidence
				? Math.round(alternative.confidence * 100)
				: undefined
		const audioQuality = getAudioQuality(qualityPercentage)

		if (!transcript) {
			sendAppsignalError(new Error('Transcript is empty'), {
				result,
				error,
			})
		}
		return {transcript, audioQuality, paragraphs}
	} catch (error) {
		setAppsignalError(error)
		throw error
	}
}
