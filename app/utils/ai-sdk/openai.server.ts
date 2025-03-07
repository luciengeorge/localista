import {openai} from '@ai-sdk/openai'
import {generateObject} from 'ai'
import {z} from 'zod'
import {generatePrompt} from '../anthropic/requests/extract-enrichment-prereqs-from-text.server'

export async function extractEnrichmentFromTextWithOpenai(rawText: string) {
	const result = await generateObject({
		model: openai('gpt-4o-mini', {
			structuredOutputs: true,
		}),
		schema: z.object({
			firstName: z.string(),
			lastName: z.string(),
			companyName: z.string(),
			email: z.string(),
		}),
		prompt: generatePrompt(rawText),
	})
	return result.object
}
