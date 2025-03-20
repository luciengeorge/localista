import {type z} from 'zod'
import {transcribeAudioBuffer as deepgramTranscribeAudioBuffer} from './deepgram.server'
import {transcribeAudioBuffer as openaiTranscribeAudioBuffer} from './openai-whisper.server'
import {
	type DeepgramSupportedLanguageCodes,
	type TranscribeAudioServices,
	TranscriptionAudioQuality,
} from './schemas'

export async function getTranscript({
	audioBuffer,
	language,
	service,
}: {
	audioBuffer: Buffer
	language: z.infer<typeof DeepgramSupportedLanguageCodes>
	service: z.infer<typeof TranscribeAudioServices>
}) {
	switch (service) {
		case 'deepgram':
			return await deepgramTranscribeAudioBuffer(audioBuffer, language)
		case 'openai':
			return await openaiTranscribeAudioBuffer(audioBuffer)
		default:
			throw new Error('Invalid service')
	}
}

export function getAudioQuality(qualityPercentage: number | undefined) {
	if (!qualityPercentage) return TranscriptionAudioQuality.enum.unknown
	if (qualityPercentage > 90) return TranscriptionAudioQuality.enum.good
	if (qualityPercentage > 60) return TranscriptionAudioQuality.enum.average
	return TranscriptionAudioQuality.enum.poor
}
