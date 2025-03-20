import fs from 'fs'
import OpenAI from 'openai'
import {z} from 'zod'
import {setAppsignalError} from '../../analytics/appsignal.server'
import {TranscriptionAudioQuality} from './schemas'

const OpenAISTTResponseSchema = z.object({
	text: z.string(),
})

export async function transcribeAudioBuffer(audioBuffer: Buffer) {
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
		return {
			transcript,
			audioQuality: TranscriptionAudioQuality.enum.unknown,
			paragraphs: {transcript},
		}
	} catch (error) {
		setAppsignalError(error)
		throw error
	}
}
