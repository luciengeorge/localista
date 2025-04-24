import Anthropic from '@anthropic-ai/sdk'
import {type MessageCreateParamsBase} from '@anthropic-ai/sdk/resources/messages.mjs'
import {type ZodSchema, type z} from 'zod'

function generateExamplesPrompt(examples: AnthropicExample[] = []) {
	const examplesJoined =
		examples && examples.length > 0
			? examples.map(
					({input, output}) =>
						`<example><input>${input}</input><ideal_output>${output}</ideal_output></example>`,
				).join
			: ''
	return examplesJoined ? `<examples>${examplesJoined}</examples>` : ''
}

export interface AnthropicExample {
	input: string
	output: string
}

interface RequestAnthrophicProps {
	prompt: string
	systemPrompt?: string
	examples?: AnthropicExample[]
	model?: string
	max_tokens?: number
	temperature?: number
	jsonSchema?: ZodSchema
}
export async function requestAnthropic<T extends ZodSchema = never>({
	prompt,
	systemPrompt,
	examples,
	jsonSchema,
	model = 'claude-3-5-sonnet-20241022',
	max_tokens = 8_192,
	temperature = 0,
}: Omit<RequestAnthrophicProps, 'jsonSchema'> & {
	jsonSchema?: T
}): Promise<T extends never ? string | null : z.infer<T> | null> {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const messages = [
		{
			role: 'user',
			content: [{type: 'text', text: prompt}],
		},
	] as MessageCreateParamsBase['messages']

	if (generateExamplesPrompt(examples)) {
		messages.push({
			role: 'user',
			content: [{type: 'text', text: generateExamplesPrompt(examples)}],
		})
	}

	const response = await anthropic.messages.create({
		model,
		max_tokens,
		temperature,
		system: systemPrompt,
		messages,
	})

	const content = response.content[0]
	if (content?.type === 'text') {
		const text = content.text
		if (jsonSchema) {
			try {
				const parsedResult = jsonSchema.safeParse(JSON.parse(text))
				if (parsedResult.success) {
					return parsedResult.data as T extends never
						? string | null
						: z.infer<T>
				}
			} catch (error) {
				console.error('Failed to parse JSON response:', error)
			}
			return null as T extends never ? string | null : z.infer<T> | null
		} else {
			return text as T extends never ? string | null : z.infer<T> | null
		}
	}

	return null as T extends never ? string | null : z.infer<T> | null
}

export async function requestTokenCountAnthropic({
	prompt,
	systemPrompt,
	examples,
}: {
	prompt: string
	systemPrompt?: string
	examples?: AnthropicExample[]
}) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const response = await anthropic.beta.messages.countTokens({
		betas: ['token-counting-2024-11-01'],
		model: 'claude-3-5-sonnet-20241022',
		system: systemPrompt,
		messages: [
			{
				role: 'user',
				content: prompt,
			},
			{
				role: 'user',
				content: [{type: 'text', text: generateExamplesPrompt(examples)}],
			},
		],
	})

	return response.input_tokens
}
