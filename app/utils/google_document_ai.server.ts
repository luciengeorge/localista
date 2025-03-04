import {DocumentProcessorServiceClient} from '@google-cloud/documentai'
import {setAppsignalError} from './appsignal.server'

const BASE64_DATA_STRING_REGEX = /^data:image\/\w+;base64,/

const GProjectId = process.env.GOOGLE_PROJECT_ID
const GDocumentOCRProcessorId = process.env.GOOGLE_DOCUMENT_OCR_PROCESSOR_ID

export function sanitizeBase64DataString(dataString: string) {
	return dataString.replace(BASE64_DATA_STRING_REGEX, '')
}

export async function extractTextFromBase64Image(
	base64Image: string,
): Promise<string | null> {
	try {
		let encodedImage = base64Image
		if (BASE64_DATA_STRING_REGEX.test(encodedImage)) {
			encodedImage = sanitizeBase64DataString(encodedImage)
		}

		const name = `projects/${GProjectId}/locations/us/processors/${GDocumentOCRProcessorId}`
		const client = new DocumentProcessorServiceClient()

		const request = {
			name,
			rawDocument: {
				content: encodedImage,
				mimeType: 'image/png',
			},
			processOptions: {
				ocrConfig: {
					enableImageQualityScores: true,
				},
				hints: {
					languageHints: ['en', 'fr'],
				},
			},
		}

		const [result] = await client.processDocument(request)
		const {document} = result

		if (document) {
			return document.text || null
		}

		return null
	} catch (error) {
		console.log({googleDocumentAiError: error})
		setAppsignalError(error)
		return null
	}
}
