import {prisma} from '@/utils/data/db.server'
import {z} from 'zod'
import {Channel, type CustomField, CustomFieldDataType} from '~/prisma/client'
import {requestAnthropic, requestTokenCountAnthropic} from '../anthropic.server'

export const JsonSchema = z.object({
	columns: z.array(z.string()),
	matches: z.record(z.string(), z.string()),
})

export const SYSTEM_PROMPT =
	'You are an expert at reading, understanding, and analyzing CSV, XLS, and XLSX files'

export const MAX_TOKENS = 8_192

export function generatePrompt(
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
   - preferredCommunicationChannel (${Object.values(Channel).join(', ')})
   - lastName (String)
   - birthdate (DateTime)
   - description (String)
   - phone (String)
   - photoUrl (String)
   - instagramHandle (String)
   - company (String)
   - companyPosition (String)
   - linkedinProfileUrl (String)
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

export async function request(csvContent: string, clientId: string) {
	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			name: true,
		},
	})

	return await requestAnthropic<typeof JsonSchema>({
		prompt: generatePrompt(csvContent, customFields),
		systemPrompt: SYSTEM_PROMPT,
		max_tokens: MAX_TOKENS,
		jsonSchema: JsonSchema,
	})
}

export async function countTokens(csvContent: string, clientId: string) {
	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			name: true,
		},
	})

	return await requestTokenCountAnthropic({
		prompt: generatePrompt(csvContent, customFields),
		systemPrompt: SYSTEM_PROMPT,
	})
}
