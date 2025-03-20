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
							text: `Extract only the visible text from this image/document. Return exactly what you see, with no additions, interpretations, or guesses.

Do not attempt to format partial text as email addresses unless you see a complete, clear email address with @ symbol and domain. If you're unsure about any text, include it as-is without formatting it as an email.

Return only the text that you can read with high confidence, preserving the original format where possible.`,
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
		// Enhance the base prompt to prevent hallucinations
		const enhancedPrompt = `${prompt}

Important: Do not guess or hallucinate information that is not clearly visible in the image. For email addresses, only extract complete and valid email addresses with @ symbol and domain that you can read with high confidence. Leave fields empty if the information is not clearly visible or if you're uncertain.`

		const mistral = new Mistral({
			apiKey: process.env['MISTRAL_API_KEY'],
		})

		const chatResponse = await mistral.chat.complete({
			model: 'pixtral-12b',
			responseFormat: {
				type: 'json_object',
			},
			temperature: 0.1,
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: enhancedPrompt,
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
