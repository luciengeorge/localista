import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {extractJSONFromBase64Image} from '~/utils/media/optical-character-recognition/mistral.server'
import {getData} from '~/utils/web-http/response.server'

const Prompt = `You are an expert system designed to parse, analyze, and process text from this image. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields or custom field types. Follow these instructions carefully:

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

Think thoroughly about each step, but do not include any explanations or comments. Present only the final JSON result as your output.`

export const ResponseDataSchema = z.object({
	firstName: z.string().optional(),
	lastName: z.string().optional(),
	companyName: z.string().optional(),
	email: z.string().optional(),
})

const ActionSchema = z.object({
	base64ImageString: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: ActionSchema})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			matches: [],
			result: submission.reply(),
		})
	}

	const {base64ImageString} = submission.value

	const data = await extractJSONFromBase64Image<typeof ResponseDataSchema>(
		base64ImageString,
		{
			prompt: Prompt,
			schema: ResponseDataSchema,
		},
	)

	if (data) {
		return await getData({
			status: 'success',
			data,
		})
	} else {
		return await getData({
			status: 'error',
			statusCode: 400,
			data,
		})
	}
}
