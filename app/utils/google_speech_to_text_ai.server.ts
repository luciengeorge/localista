import {SpeechClient, protos} from '@google-cloud/speech'
import {setAppsignalError} from './appsignal.server'

const BASE64_DATA_STRING_REGEX = /^data:audio\/\w+;base64,/

export function sanitizeBase64DataString(dataString: string): string {
	return dataString.replace(BASE64_DATA_STRING_REGEX, '')
}

export async function extractTextFromBase64Audio(
	base64Audio: string,
): Promise<string | null> {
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
				languageCode: 'fr-FR',
				alternativeLanguageCodes: ['en-US'],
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
