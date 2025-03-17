import {Mistral} from '@mistralai/mistralai'
import {type z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'

export async function extractTextFromBase64Image(base64ImageString: string) {
	try {
		const mistral = new Mistral({
			apiKey: process.env['MISTRAL_API_KEY'],
		})

		const chatResponse = await mistral.chat.complete({
			model: 'pixtral-12b',
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: `Extract the raw text from this image/document and return as plain text, with no extra formatting in a single string`,
						},
						{
							type: 'image_url',
							imageUrl: base64ImageString,
						},
					],
				},
			],
		})

		return (chatResponse.choices?.[0].message.content ?? '') as string
	} catch (error) {
		console.log(error)
		setAppsignalError(error)
		return null
	}
}

export async function extractJSONFromBase64Image<
	T extends z.ZodSchema<any> | undefined,
>(
	base64ImageString: string,
	promptOptions: {prompt: string; schema: z.ZodSchema<any>},
): Promise<T extends z.ZodSchema<any> ? z.infer<T> | null : null> {
	try {
		const {prompt, schema} = promptOptions

		const mistral = new Mistral({
			apiKey: process.env['MISTRAL_API_KEY'] ?? '',
		})

		const chatResponse = await mistral.chat.complete({
			model: 'pixtral-12b',
			responseFormat: {
				type: 'json_object',
			},
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: prompt,
						},
						{
							type: 'image_url',
							imageUrl: base64ImageString,
						},
					],
				},
			],
		})

		const response = chatResponse.choices?.[0].message.content

		if (!response) throw new Error('No response from Mistral')

		const rawJSON = response as string
		const parsedResult = schema.safeParse(JSON.parse(rawJSON))
		if (parsedResult.success) {
			return parsedResult.data
		} else {
			return null as any
		}
	} catch (error) {
		console.log(error)
		setAppsignalError(error)
		return null as any
	}
}
