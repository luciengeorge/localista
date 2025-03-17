import {Mistral} from '@mistralai/mistralai'
import {type ZodSchema} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'

export async function extractTextFromBase64Image(
	base64ImageString: string,
	promptOptions?: {prompt: string; schema?: ZodSchema},
) {
	try {
		const mistral = new Mistral({
			apiKey: process.env['MISTRAL_API_KEY'] ?? '',
		})

		// const result = await mistral.ocr.process({
		// 	model: 'mistral-ocr-latest',
		// 	document: {
		// 		type: 'image_url',
		// 		imageUrl: base64ImageString,
		// 	},
		// })

		const chatResponse = await mistral.chat.complete({
			model: 'pixtral-12b',
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: `You are an expert system designed to parse, analyze, and the text from this OCR scans. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields. Follow these instructions carefully:


Analyze the text content and identify segments/values that might match the following fields:
- firstName
- lastName
- companyName
- email

Provide your response as a JSON object with these fields as keys. If a field is not found in the text, omit it from the JSON output. Do not include any explanations or additional text in your response.

Your entire response should be valid JSON. For example:

<required_output>
{
  "firstName": "John",
  "lastName": "Doe",
  "companyName": "Example Company",
  "email": "john.doe@example.com"
}
</required_output>

Capitalise values where you deem suitable

If a value is fully uppercase, please downcase and capitalise it

Allow yourself to your best judement to correct errors that you deem likely, for example in an email value, swap .corn for .com (OCR sometimes confuses 'm' with 'rn')

The JSON output MUST be complete and valid. Do not include any additional formatting or new lines  in the JSON output.

Present only final and valid JSON as your output.
`,
						},
						{
							type: 'image_url',
							imageUrl: base64ImageString,
						},
					],
				},
			],
		})

		const documentText = (
			chatResponse.choices?.[0].message.content as string
		).replace(/```json|\n|```| /g, '')

		console.log({documentText})

		return ''
	} catch (error) {
		console.log({mistralError: error})
		setAppsignalError(error)
		return null
	}
}
