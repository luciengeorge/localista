import {SpeechClient, protos} from '@google-cloud/speech'
import {setAppsignalError} from './appsignal.server'

const BASE64_DATA_STRING_REGEX = /^data:audio\/\w+;base64,/

export function sanitizeBase64DataString(dataString: string): string {
	return dataString.replace(BASE64_DATA_STRING_REGEX, '')
}

type GoogleSpeechToTextOptions = {
	base64Audio: string
	language?: 'en-US' | 'fr-FR'
	onResult: (text: string) => void
	onError?: (error: any) => void
}

export async function googleSpeechToText({
	base64Audio,
	language,
}: GoogleSpeechToTextOptions): Promise<string | null> {
	try {
		let encodedAudio = base64Audio
		if (BASE64_DATA_STRING_REGEX.test(base64Audio)) {
			encodedAudio = sanitizeBase64DataString(base64Audio)
		}

		const client = new SpeechClient()
		const request = {
			audio: {
				content: encodedAudio,
			},
			config: {
				encoding:
					protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding
						.LINEAR16,
				sampleRateHertz: 16000,
				languageCode: language || 'en',
				enableAutomaticPunctuation: true,
			},
		}

		const [response] = await client.recognize(request)

		const transcription = response.results
			?.map(result => result.alternatives?.[0]?.transcript)
			.join(' ')

		if (transcription) {
			return transcription
		}

		return null
	} catch (error) {
		console.error('Error during transcription:', error)
		setAppsignalError(error)
		return null
	}
}
