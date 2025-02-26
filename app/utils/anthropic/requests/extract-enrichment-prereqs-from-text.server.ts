import {z} from 'zod'
import {
	requestAnthropic,
	requestTokenCountAnthropic,
	type AnthropicExample,
} from '../anthropic.server'

export const JSON_SCHEMA = z.object({
	firstName: z.string(),
	lastName: z.string(),
	companyName: z.string().optional().default(''),
	email: z.string().optional().default(''),
})

const EXAMPLES: AnthropicExample[] = [
	{
		input: `
KIM LOU WAN Managing Director
to (987)45754567 8365.96864997
0 132 Siin Slf401, Lakeymni Lane NY 87903
info@testcompany.com
`,
		output: `{
  "firstName": "KIM",
  "lastName": "LOU WAN",
  "companyName": "testcompany"
}`,
	},
	{
		input: `
Will Neve Software Developer @ Localista,,, London
asd a zzzz 1234
william@localista.club
`,
		output: `{
  "firstName": "William",
  "lastName": "Neve",
  "companyName": "Localista",
  "email": "william@localista.club"
}`,
	},
]

function GENERATE_PROMPT(rawText: string) {
	return `You will be given raw text from an OCR scan. Your task is to extract specific information from this text, if present. Here is the raw text:

<raw_text>
${rawText}
</raw_text>

Extract the following fields from the text, if they are present:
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

Remember, only include the JSON output in your response, nothing else.
`
}

export async function REQUEST(rawText: string) {
	return await requestAnthropic<typeof JSON_SCHEMA>({
		prompt: GENERATE_PROMPT(rawText),
		examples: EXAMPLES,
		jsonSchema: JSON_SCHEMA,
	})
}

export async function COUNT_TOKENS(rawText: string) {
	return await requestTokenCountAnthropic({
		prompt: GENERATE_PROMPT(rawText),
		examples: EXAMPLES,
	})
}
