import Anthropic from '@anthropic-ai/sdk'
import {type MessageCreateParamsBase} from '@anthropic-ai/sdk/resources/messages.mjs'
import {Channel, type CustomField, CustomFieldDataType} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './db.server'

export const ParseCsvSchema = z.object({
	columns: z.array(z.string()),
	matches: z.record(z.string(), z.string()),
})

export const AIExtractFieldsSchema = z.object({
	matches: z.array(
		z.object({
			value: z.string(),
			fieldName: z.string(),
			dataType: z.string(),
			customFieldId: z.string().nullable(),
		}),
	),
	textQuality: z.union([z.literal('good'), z.literal('bad')]),
})

const SYSTEM_PROMPT =
	'You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files'

export const MAX_TOKENS = 200_000

export function generateCSVPrompt(
	csvContent: string,
	customFields: Pick<CustomField, 'id' | 'name'>[],
) {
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

2. For any columns that don't match the core fields, try to match them to a custom field. Here are the custom fields you can match to:
   - ${customFields.map(cf => `- ${cf.name}`).join('\n')}

3. For any columns that don't match core fields, categorize them as custom fields with one of these types:
   - ${Object.values(CustomFieldDataType).join('\n - ')}

4. Create a "matches" object mapping column names to a corresponding field or datatype.

5. If a column does not match any of the core fields or custom fields, default to TEXT.

6. If a column represents some sort of postal code, default to TEXT.

7. Do not translate content in different languages.

8. Prepare the final result as a JSON object with this structure:
   {
     "columns": [
       // List of column names
     ],
     "matches": {
       // Column name to field/datatype matches
     },
   }

9. The key 'matches' should hold an object, where the key is a column name and the value is a string representing the matched field name or datatype

10. The JSON output SHOULD IMPERATIVELY be COMPLETE and VALID.

11. DO NOT wait for further instructions. DO NOT wait for a confirmation to proceed with the full JSON output.

12. DO NOT include any additional text or comments in the JSON output.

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
<customFields>
(232342342, address, TEXT)
</customFields>
<ideal_output>
{
  "matches": [
    {
      "value": "KIM",
      "fieldName": "firstName",
      "dataType": "CORE",
      "customFieldId": null
    },
    {
      "value": "LOU WAN",
      "fieldName": "lastName",
      "dataType": "CORE",
      "customFieldId": null
    },
    {
      "value": "Managing Director",
      "fieldName": "description",
      "dataType": "CORE",
      "customFieldId": null
    },
    {
      "value": "+98745754567",
      "fieldName": "phone",
      "dataType": "CORE",
      "customFieldId": null
    },
    {
      "value": "132 Siin Slf401, Lakeymni Lane NY 87903",
      "fieldName": "address",
      "dataType": "TEXT",
      "customFieldId": "232342342"
    },
    {
      "value": "info@creativedevelopers.com",
      "fieldName": "email",
      "dataType": "CORE",
      "customFieldId": null
    }
  ],
  "textQuality": "good"
}
</ideal_output>
</example>
</examples>`

type CustomFieldType = {
	id: string
	fieldName: string
	dataType: CustomFieldDataType
}

export function generateParseTextPrompt(
	rawText: string,
	customFields: CustomFieldType[],
) {
	return `You are an expert system designed to parse, analyze, and process raw text from OCR scans. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields or custom field types. Follow these instructions carefully:

Here is the raw text content from a scan that you need to analyze:

<ocr_content>
${rawText}
</ocr_content>

Analyze the text content and identify segments/values that might match the following core fields:
- email (String)
- firstName (String)
- channel (One of: {{Channel}})
- lastName (String)
- birthdate (DateTime)
- description (String)
- phone (String)
- photoUrl (String)
- instagramHandle (String)
- tags (String)

For any identified data that DOES match core fields, categorise them as data type: 'CORE'

For any identified data that DOESN'T match core fields, match them to any of these custom fields in brackets, where the first value is the fieldName and the second is the data type: ex (id, experience, TEXT)
${customFields.map(cf => `(${cf.id}, ${cf.fieldName}, ${cf.dataType})`).join(', ')}

For any other identified data that does not match EITHER a core or custom field, DO NOT include a MatchObject for it

Create an array of MatchObject's for each matched segment. Each MatchObject must be structured exactly as follows, for CORE fields 'customFieldId' should be NULL, for CUSTOM fields 'customFieldId' should be the id in the matches custom field param

example match objects:

CORE field
<MatchObject>
{"value": "example@email.com", "fieldName": "email", "dataType": "TEXT", customFieldId: NULL}
</MatchObject>

CUSTOM field
<MatchObject>
{"value": "louis vuitton", "fieldName": "brand", "dataType": "TEXT", customFieldId: "sdfsdf4we5sdfgsdfs"}
</MatchObject>

Do not create a MatchObject for data that doesn't match core or custom fields. Do not translate content in different languages.

Prepare the final result as a JSON object with this structure:
{
  "matches": MatchObject[],
  "textQuality": "good" | "bad"
}

Format any phone number by appending correct international code (from best judgement, defaulting to FR if not certain), ONLY if not already present. Use leading '+' for international format. Common codes: US/Canada +1, UK +44, Australia +61, China +86, India +91, Japan +81, Germany +49, France +33, Spain +34, Italy +39. For all other countries, reference standard ITU E.164 codes. If domestic format has leading 0, remove it when adding international code. Validate final number is between 8-15 digits total. Example: "07123456789" (UK) becomes "+447123456789".

Capitalise values where you deem suitable, but UNDER NO CIRCUMSTANCES alter the fieldName in a MatchObject

If a value is fully uppercase, please downcase and capitalise it

For Instagram handles do not include, or if present omit, the '@'

Allow yourself to your best judement to correct errors that you deem likely, for example in an email value, swap .corn for .com (OCR sometimes confuses 'm' with 'rn')

Some of the custom field's names provided might be in french, use your judgement to match any language values to these, but do not translate or alter the name of the fields under any circumstances

Set the 'textQuality' to 'bad' only if the provided text is so broken that NO readable or structured words can be processed for matches. In all other cases, even if 0 matches are found, set the 'textQuality' to 'good'. If no matches are found, include an empty "matches" array in the JSON object.

The JSON output MUST be complete and valid. Do not wait for further instructions or confirmation. Do not include any additional text or comments in the JSON output.

Think thoroughly about each step, but do not include any explanations or comments. Present only the final JSON result as your output.`
}

export async function parseText(
	rawText: string,
	customFields: CustomFieldType[],
) {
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
			content: [
				{type: 'text', text: generateParseTextPrompt(rawText, customFields)},
			],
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
		const result = AIExtractFieldsSchema.safeParse(JSON.parse(text))
		if (result.success) {
			return result.data
		} else {
			return null
		}
	}

	return null
}

export async function parseCSV(csvContent: string, clientId: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			name: true,
		},
	})

	const messages = [
		{
			role: 'user',
			content: [
				{type: 'text', text: generateCSVPrompt(csvContent, customFields)},
			],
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

export async function countTokens(content: string, clientId: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			name: true,
		},
	})

	const response = await anthropic.beta.messages.countTokens({
		betas: ['token-counting-2024-11-01'],
		model: 'claude-3-5-sonnet-20241022',
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: 'user',
				content: generateCSVPrompt(content, customFields),
			},
		],
	})

	return response.input_tokens
}
