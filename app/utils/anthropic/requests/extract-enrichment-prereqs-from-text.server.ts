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
	return `You are an expert system designed to parse, analyze, and process raw text from OCR scans. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields. Follow these instructions carefully:

Here is the raw text content from a scan that you need to analyze:

<ocr_content>
${rawText}
</ocr_content>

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

The JSON output MUST be complete and valid. Do not wait for further instructions or confirmation. Do not include any additional text or comments in the JSON output.

Think thoroughly about each step, but do not include any explanations or comments. Present only the final JSON result as your output.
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
