import {Channel, CustomFieldDataType} from '@prisma/client'

import Anthropic from '@anthropic-ai/sdk'

const SYSTEM_PROMPT =
	'You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files'

export const MAX_TOKENS = 200_000

export function generatePrompt(csvContent: string) {
	return `You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files. Your task is to parse a given CSV file and match its columns to specific fields or custom field types. Follow these instructions carefully:

1. Read and analyze the CSV content provided in the {{CSV_CONTENT}} variable.

2. Match the columns from the CSV to the following core fields (each field can be matched only once):
   - firstName (String)
   - channel (${Object.values(Channel).join(', ')})
   - lastName (String)
   - birthdate (DateTime)
   - description (String)
   - phone (String)
   - instagramHandle (String)
   - tags (String)

3. For columns that don't match any core fields, categorize them as custom fields with one of these types:
   - ${Object.values(CustomFieldDataType).join('\n -')}

   Note: You can assign multiple custom fields to the same datatype.

4. Create a "matches" object where keys are column names and values are assigned fields or datatypes. Use null for unmatched columns. Example:
   {
     "Channel": "channel",
     "First Name": "firstName",
     "Custom field": null
   }

5. Parse the rows in the CSV according to these rules:
   - firstName, lastName, description, instagramHandle, custom TEXT: Keep as is
   - channel: make sure it is formatted correctly according to the possible values listed above. If a channel is invalid or not provided, replace it with ${Channel.EMAIL}
   - birthdate: Convert to ISOString
   - phone or custom PHONE: Validate format (any country, with/without country code)
   - tags: Ensure it's a comma-separated string
   - custom DATETIME: Convert to ISOString
   - custom EMAIL: Keep as is
   - custom MONEY: Format as "<CURRENCY_CODE> <AMOUNT>"
   - custom NUMBER: Parse as number, return null if invalid
   - custom SELECT: Keep as is
   - custom URL: Keep as is
   - custom BOOLEAN: Return equivalent true or false value

6. Some rows may have empty values. That is okay, keep them empty.

7. Discard any invalid rows.

8. Do not translate content in different languages, but match columns and custom fields to the best of your ability.

9. Return the final result as a JSON object with this structure:
   {
     "records": [
       {
         // Parsed row data
       },
       // More rows...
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

10. the final result should contain all valid rows in the "records" array

11. Do not add any explanations around the final JSON result.

12. Return only the JSON result. Nothing else.

Now, parse the following CSV content and return the result according to these instructions:

<csv_content>
${csvContent}
</csv_content>`
}

export async function parseCSV(csvContent: string) {
	const anthropic = new Anthropic({
		apiKey: process.env.ANTHROPIC_API_KEY,
	})

	const stream = await anthropic.messages.create({
		stream: true,
		model: 'claude-3-5-sonnet-20241022',
		max_tokens: 1000,
		temperature: 0,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: 'user',
				content: [
					{
						type: 'text',
						text: generatePrompt(csvContent),
					},
				],
			},
		],
	})

	let response = ''
	for await (const messageStreamEvent of stream) {
		console.log(messageStreamEvent)
		if (
			messageStreamEvent.type === 'content_block_delta' &&
			messageStreamEvent.delta.type === 'text_delta'
		) {
			response += messageStreamEvent.delta.text
		} else if (
			messageStreamEvent.type === 'content_block_start' &&
			messageStreamEvent.content_block.type === 'text'
		) {
			response += messageStreamEvent.content_block.text
		}
	}
	console.log(response)
	try {
		return JSON.parse(response)
	} catch (error) {
		console.error(error)
		return null
	}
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
