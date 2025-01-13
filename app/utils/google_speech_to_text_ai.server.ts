import {SpeechClient, protos} from '@google-cloud/speech'
import {setAppsignalError} from './appsignal.server'

const BASE64_DATA_STRING_REGEX = /^data:audio\/\w+;base64,/

export function sanitizeBase64DataString(dataString: string): string {
	return dataString.replace(BASE64_DATA_STRING_REGEX, '')
}

export async function extractTextFromBase64Audio(
	base64Wav: string,
): Promise<string | null> {
	try {
		let encodedAudio = base64Wav
		if (BASE64_DATA_STRING_REGEX.test(base64Wav)) {
			encodedAudio = sanitizeBase64DataString(base64Wav)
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
				languageCode: 'fr-FR',
				alternativeLanguageCodes: ['en-US'],
				enableAutomaticPunctuation: true,
			},
		}

		const [response] = await client.recognize(request)

		const transcription = response.results
			?.map(result => result.alternatives?.[0]?.transcript)
			.join(' ')

		console.log({response})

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
