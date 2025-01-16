import {SpeechClient, protos} from '@google-cloud/speech'
import {setAppsignalError} from './appsignal.server'

const BASE64_DATA_STRING_REGEX = /^data:audio\/\w+;base64,/

export function sanitizeBase64DataString(dataString: string): string {
	return dataString.replace(BASE64_DATA_STRING_REGEX, '')
}

export async function extractTextFromBase64Audio(
	base64Wav: string,
): Promise<[string | null, boolean]> {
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
		const resultQualities: boolean[] = []
		const transcription = response.results
			?.map(result => {
				const confident = (result.alternatives?.[0]?.confidence ?? 0) > 0.7
				resultQualities.push(confident)
				return result.alternatives?.[0]?.transcript
			})
			.join(' ')
		const badAudioQuality =
			resultQualities.filter(q => !q).length >=
			Math.ceil(resultQualities.length / 2)
		// ? more than half of results are below confidence threshold

		if (transcription && badAudioQuality) {
			return [transcription, true]
		} else if (transcription) {
			return [transcription, false]
		} else {
			return [null, false]
		}
	} catch (error) {
		console.error('Error during transcription:', error)
		setAppsignalError(error)
		return [null, false]
	}
}
