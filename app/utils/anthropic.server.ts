import Anthropic from '@anthropic-ai/sdk'
import {type MessageCreateParamsBase} from '@anthropic-ai/sdk/resources/messages.mjs'
import {Channel, CustomFieldDataType} from '@prisma/client'

const SYSTEM_PROMPT =
	'You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files'

export const MAX_TOKENS = 200_000

export function generatePrompt(csvContent: string) {
	return `You are an expert system designed to parse, analyze, and process CSV data. Your task is to interpret the provided CSV content, match its columns to specific fields or custom field types, and then process the data according to a set of rules. Please follow these instructions carefully:

Here is the CSV content you need to analyze:

<csv_content>
${csvContent}
</csv_content>

Your task involves several steps:

1. Analyze the CSV content and match columns to core fields:
   - firstName (String)
   - channel (${Object.values(Channel).join(', ')})
   - lastName (String)
   - birthdate (DateTime)
   - description (String)
   - phone (String)
   - instagramHandle (String)
   - tags (String)

2. For any columns that don't match core fields, categorize them as custom fields with one of these types:
   - ${Object.values(CustomFieldDataType).join('\n - ')}

3. Create a "matches" object mapping column names to assigned fields or datatypes.

4. Parse the rows in the CSV according to these rules:
   - Keep firstName, lastName, description, instagramHandle, and custom TEXT as is
   - Ensure channel is formatted correctly (use EMAIL if invalid or not provided)
   - Convert birthdate to ISOString
   - Validate phone or custom PHONE format
   - Ensure tags is a comma-separated string
   - Convert custom DATETIME to ISOString
   - Keep custom EMAIL as is
   - Format custom MONEY as "<CURRENCY_CODE> <AMOUNT>"
   - Parse custom NUMBER as number (null if invalid)
   - Keep custom SELECT, URL as is
   - Convert custom BOOLEAN to equivalent true or false value

5. Keep empty values, but ensure all records have all columns present.

6. Discard invalid rows (those not adhering to CSV parsing rules or missing required fields: firstName, lastName, and email).

7. Do not translate content in different languages.

8. Prepare the final result as a JSON object with this structure:
   {
     "records": [
       // List of ALL valid parsed rows
     ],
     "columns": [
       // List of column names
     ],
     "matches": {
       // Column name to field/datatype matches
     },
     "total": <NUMBER_OF_ROWS>,
     "discarded": <NUMBER_OF_DISCARDED_ROWS>
   }

9. All rows from the CSV file SHOULD be present in the final JSON object, except invalid rows.

10. DO NOT abbreviate the actual records output for brevity. ALL VALID ROWS MUST BE PRESENT.

11. DO NOT truncate the actual records output for brevity. ALL VALID ROWS MUST BE PRESENT.

12. The JSON output SHOULD IMPERATIVELY be COMPLETE and VALID.

13. DO NOT wait for further instructions. DO NOT wait for a confirmation to proceed with the full JSON output.

14. DO NOT include any additional text or comments in the JSON output.

Think thoroughly about each step but do not include any additional text or comments. The only output should be the final JSON result.

After completing all steps, present only the final JSON result without any additional explanations.`
}

export async function parseCSV(csvContent: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	let completeResponse = ''
	let attemptCount = 0
	const MAX_ATTEMPTS = 3

	while (attemptCount < MAX_ATTEMPTS) {
		attemptCount++

		const messages = [] as MessageCreateParamsBase['messages']
		if (completeResponse) {
			messages.push(
				{
					role: 'user',
					content: [{type: 'text', text: generatePrompt(csvContent)}],
				},
				{role: 'assistant', content: completeResponse},
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: 'The response was cut off. Please continue exactly where you left off, ensuring the JSON is complete and valid. Do not repeat any information already provided.',
						},
					],
				},
			)
		} else {
			messages.push({
				role: 'user',
				content: [{type: 'text', text: generatePrompt(csvContent)}],
			})
		}

		const stream = await anthropic.messages.create({
			stream: true,
			model: 'claude-3-5-sonnet-20241022',
			max_tokens: 8_192,
			temperature: 0,
			system: SYSTEM_PROMPT,
			messages,
		})

		let currentResponse = ''
		let isMaxTokens = false

		for await (const messageStreamEvent of stream) {
			console.log(messageStreamEvent)
			if (
				messageStreamEvent.type === 'content_block_delta' &&
				messageStreamEvent.delta.type === 'text_delta'
			) {
				currentResponse += messageStreamEvent.delta.text
			} else if (
				messageStreamEvent.type === 'content_block_start' &&
				messageStreamEvent.content_block.type === 'text'
			) {
				currentResponse += messageStreamEvent.content_block.text
			} else if (
				messageStreamEvent.type === 'message_delta' &&
				messageStreamEvent.delta.stop_reason === 'max_tokens'
			) {
				isMaxTokens = true
			}
		}

		completeResponse += currentResponse

		try {
			const parsedResponse = JSON.parse(completeResponse.replace('\n', ''))
			return parsedResponse
		} catch (error) {
			if (isMaxTokens && attemptCount < MAX_ATTEMPTS) {
				continue
			}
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
				content: generatePrompt(content),
			},
		],
	})

	return response.input_tokens
}
