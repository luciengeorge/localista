import {Mistral} from '@mistralai/mistralai'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'

export async function extractTextFromBase64Image(base64ImageString: string) {
	try {
		const mistral = new Mistral({
			apiKey: process.env['MISTRAL_API_KEY'] ?? '',
		})

		const result = await mistral.ocr.process({
			model: 'Focus',
			document: {
				documentUrl: 'https://dutiful-horst.org',
			},
		})

		console.log({mistralResult: JSON.stringify(result)})

		if (!result.pages) {
			throw new Error(`Mistral OCR API request failed`)
		}

		// TODO
		const documentText = ''

		return documentText
	} catch (error) {
		setAppsignalError(error)
		return null
	}
}
