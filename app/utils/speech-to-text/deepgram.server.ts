import {createClient} from '@deepgram/sdk'
import type {
	TranscriptionAudioQuality,
	TranscriptionResult,
} from '~/routes/api+/notes+/transcribe_audio'
import {setAppsignalError} from '../appsignal.server'

export async function transcribeAudioBuffer(
	audioBuffer: Buffer,
): Promise<TranscriptionResult> {
	try {
		const deepgram = createClient(process.env.DEEPGRAM_API_KEY)

		const {result, error} = await deepgram.listen.prerecorded.transcribeFile(
			audioBuffer,
			{
				model: 'nova-3',
				smart_format: true,
				punctuate: true,
			},
		)
		if (error) throw error

		console.log({result})

		const transcription =
			result?.results.utterances
				?.map(utterance => utterance.transcript)
				.join(' ') ?? null
		const words = result?.results?.utterances?.flatMap(
			utterance => utterance.words,
		)
		const wordCount = words?.length ?? 0
		const qualityWordCount =
			words?.filter(word => word.confidence > 0.3).length ?? 0
		const qualityPercentage =
			wordCount > 0
				? Math.round((qualityWordCount / wordCount) * 100)
				: undefined
		let audioQuality: TranscriptionAudioQuality = 'unknown'
		if (qualityPercentage) {
			audioQuality =
				qualityPercentage > 90
					? 'good'
					: qualityPercentage > 60
						? 'average'
						: 'poor'
		}

		return {transcription, audioQuality}
	} catch (error) {
		console.error('Error during deepgram transcription:', error)
		setAppsignalError(error)
		throw error
	}
}
