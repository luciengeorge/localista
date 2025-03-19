import fs from 'fs'
import OpenAI from 'openai'
import {z} from 'zod'
import type {
	TranscriptionAudioQuality,
	TranscriptionResult,
} from '~/routes/api+/notes+/transcribe_audio'
import {setAppsignalError} from '../../analytics/appsignal.server'

const OpenAISTTResponseSchema = z.object({
	text: z.string(),
})

export async function transcribeAudioBuffer(
	audioBuffer: Buffer,
): Promise<TranscriptionResult> {
	try {
		const openai = new OpenAI()

		const filePath = `/tmp/transcription-audio.wav`
		fs.writeFileSync(filePath, audioBuffer)
		const transcription = await openai.audio.transcriptions.create({
			file: fs.createReadStream(filePath),
			model: 'whisper-1',
		})
		fs.unlinkSync(filePath)

		const resultData = OpenAISTTResponseSchema.parse(transcription)
		const transcript = resultData.text
		const audioQuality: TranscriptionAudioQuality = 'unknown'
		return {transcript, audioQuality}
	} catch (error) {
		console.error('Error during openai whisper transcription:', error)
		setAppsignalError(error)
		throw error
	}
}
