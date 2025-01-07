import Anthropic from '@anthropic-ai/sdk'
import {type MessageCreateParamsBase} from '@anthropic-ai/sdk/resources/messages.mjs'
import {Channel, CustomFieldDataType} from '@prisma/client'
import {z} from 'zod'

export const ParseCsvSchema = z.object({
	columns: z.array(z.string()),
	matches: z.record(z.string(), z.string()),
})

export const AiParseTextSchema = z.object({
	matches: z.array(
		z.object({
			value: z.string(),
			fieldName: z.string(),
			dataType: z.string(),
		}),
	),
	textQuality: z.union([z.literal('good'), z.literal('bad')]),
})

const SYSTEM_PROMPT =
	'You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files'

export const MAX_TOKENS = 200_000

export function generateCSVPrompt(csvContent: string) {
	return `You are an expert system designed to parse, analyze, and process CSV data. Your task is to interpret the provided CSV content, match its columns to specific fields or custom field types, and then process the data according to a set of rules. Please follow these instructions carefully:

Here is the headers of the CSV content you need to analyze:

<csv_content>
${csvContent}
</csv_content>

Your task involves several steps:

1. Analyze the CSV content and match columns to core fields:
   - email (String)
   - firstName (String)
   - channel (${Object.values(Channel).join(', ')})
   - lastName (String)
   - birthdate (DateTime)
   - description (String)
   - phone (String)
   - photoUrl (String)
   - instagramHandle (String)
   - tags (String)

2. For any columns that don't match core fields, categorize them as custom fields with one of these types:
   - ${Object.values(CustomFieldDataType).join('\n - ')}

3. Create a "matches" object mapping column names to assigned fields or datatypes.

4. If a column does not match any of the core fields or custom fields, default to TEXT.

5. Do not translate content in different languages.

6. Prepare the final result as a JSON object with this structure:
   {
     "columns": [
       // List of column names
     ],
     "matches": {
       // Column name to field/datatype matches
     },
   }

7. The JSON output SHOULD IMPERATIVELY be COMPLETE and VALID.

8. DO NOT wait for further instructions. DO NOT wait for a confirmation to proceed with the full JSON output.

9. DO NOT include any additional text or comments in the JSON output.

Think thoroughly about each step but do not include any additional text or comments. The only output should be the final JSON result.

After completing all steps, present only the final JSON result without any additional explanations.`
}

const parseTextExample = `
<examples>
<example>
<Channel>
email
</Channel>
<rawText>
KIM LOU WAN Managing Director
to (987)45754567 8365.96864997
0 132 Siin Slf401, Lakeymni Lane NY 87903
infopaealivederelopets corn

DEVELOPERS

</rawText>
<CustomFieldDataType>
EMAIL , DATETIME , MONEY , NUMBER , PHONE , SELECT , TEXT , URL , BOOLEAN
</CustomFieldDataType>
<ideal_output>
{
  "matches": [
    {
      "value": "KIM",
      "fieldName": "firstName",
      "dataType": "CORE"
    },
    {
      "value": "LOU WAN",
      "fieldName": "lastName",
      "dataType": "CORE"
    },
    {
      "value": "Managing Director",
      "fieldName": "description",
      "dataType": "CORE"
    },
    {
      "value": "+98745754567",
      "fieldName": "phone",
      "dataType": "CORE"
    },
    {
      "value": "132 Siin Slf401, Lakeymni Lane NY 87903",
      "fieldName": "custom_address",
      "dataType": "TEXT"
    },
    {
      "value": "info@creativedevelopers.com",
      "fieldName": "email",
      "dataType": "CORE"
    }
  ],
  "textQuality": "good"
}
</ideal_output>
</example>
</examples>`

export function generateParseTextPrompt(rawText: string) {
	return `You are an expert system designed to parse, analyze, and process raw text from OCR scans. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields or custom field types. Please follow these instructions:

Here is the raw text content from a scan that you need to analyze:

<ocr_content>
${rawText}
</ocr_content>

Your task involves several steps:

1. Analyze the text content and identify and segments/values that might match core fields:
   - email (String)
   - firstName (String)
   - channel (${Object.values(Channel).join(', ')})
   - lastName (String)
   - birthdate (DateTime)
   - description (String)
   - phone (String)
   - photoUrl (String)
   - instagramHandle (String)
   - tags (String)

2. For any identified data that doesn't match core fields, categorize them as custom fields:
   - ${Object.values(CustomFieldDataType).join('\n - ')}

3. Create an array of MatchObject's for each matched segement, each object should IMPERATIVELY be structured as the following example

<MatchObject type example>
  {"value": "william@localista.club", "fieldName": "email", "dataType": "TEXT"}
</MatchObject type example>

If identified data doesn't match core or custom fields, no match object should be created

5. Do not translate content in different languages.

6. Prepare the final result as a JSON object with this structure:
    {
     "matches": MatchObject[],
     "textQuality": 'good' | 'bad'
   }

If the text provided is broken such that NO readable or structured words can be processed for matches, set the 'textQuality' to 'bad'

In ALL other cases, even if 0 matches are found, set the 'textQuality' to 'good'

If no matches are found, the "matches" array should still be present in the JSON object but EMPTY


7. The JSON output SHOULD IMPERATIVELY be COMPLETE and VALID.

8. DO NOT wait for further instructions. DO NOT wait for a confirmation to proceed with the full JSON output.

9. DO NOT include any additional text or comments in the JSON output.

Think thoroughly about each step but do not include any additional text or comments. The only output should be the final JSON result.

After completing all steps, present only the final JSON result without any additional explanations.`
}

export async function parseText(rawText: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const messages = [
		{
			role: 'user',
			content: [{type: 'text', text: parseTextExample}],
		},
		{
			role: 'user',
			content: [{type: 'text', text: generateParseTextPrompt(rawText)}],
		},
	] as MessageCreateParamsBase['messages']

	const response = await anthropic.messages.create({
		model: 'claude-3-5-sonnet-20241022',
		max_tokens: 8_192,
		temperature: 0,
		system: SYSTEM_PROMPT,
		messages,
	})

	const content = response.content[0]
	if (content.type === 'text') {
		const text = content.text
		const result = AiParseTextSchema.safeParse(JSON.parse(text))
		if (result.success) {
			return result.data
		} else {
			return null
		}
	}

	return null
}

export async function parseCSV(csvContent: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const messages = [
		{
			role: 'user',
			content: [{type: 'text', text: generateCSVPrompt(csvContent)}],
		},
	] as MessageCreateParamsBase['messages']

	const response = await anthropic.messages.create({
		model: 'claude-3-5-sonnet-20241022',
		max_tokens: 8_192,
		temperature: 0,
		system: SYSTEM_PROMPT,
		messages,
	})

	const content = response.content[0]
	if (content.type === 'text') {
		const text = content.text
		const result = ParseCsvSchema.safeParse(JSON.parse(text))
		if (result.success) {
			return result.data
		} else {
			return null
		}
	}

	return null
}

export async function countTokens(content: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const response = await anthropic.beta.messages.countTokens({
		betas: ['token-counting-2024-11-01'],
		model: 'claude-3-5-sonnet-20241022',
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: 'user',
				content: generateCSVPrompt(content),
			},
		],
	})

	return response.input_tokens
}
