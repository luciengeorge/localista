import {parseWithZod} from '@conform-to/zod'
import {auth} from '@trigger.dev/sdk/v3'
import {data} from 'react-router'
import {z} from 'zod'
import {enrichTask} from '~/tasks/enrich-task'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {extractJSONFromBase64Image} from '~/utils/media/ocr/mistral.server'
import {ResponseDataSchema} from '~/utils/media/ocr/schemas.server'
import {getData} from '~/utils/web-http/response.server'
import type {Route} from './+types/extract-enrichment-fields'

const PROMPT = `You are an expert system designed to parse, analyze, and process text from an image. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields. Follow these instructions carefully:

Here is the text content extracted from the image:
<image_text>
{{IMAGE_TEXT}}
</image_text>

Analyze the text content and identify segments/values that might match the following fields:
- firstName
- lastName
- companyName
- companyPosition (job title, role or position in the company)
- email
- phoneNumber

Provide your response as a JSON object with these fields as keys. If a field is not found in the text, OMIT it from the JSON output. Do NOT include any explanations or additional text in your response.

Your entire response should be valid JSON. For example:

{
  "firstName": "John",
  "lastName": "Doe",
  "companyName": "Example Company",
  "companyPosition": "Marketing Director",
  "email": "john.doe@example.com",
  "phoneNumber": "+33769123456"
}

Capitalize values where you deem suitable. If a value is fully uppercase, please downcase and capitalize it.

Allow yourself to use your best judgment to correct errors that you deem likely, for example in an email value, swap .corn for .com (OCR sometimes confuses 'm' with 'rn').

Do NOT make up any values, only use values that are explicitly stated in the text.

Important: Do not guess or hallucinate information that is not clearly visible in the image. For email addresses, only extract complete and valid email addresses with @ symbol and domain that you can read with high confidence. Leave fields empty if the information is not clearly visible or if you're uncertain.

For phone numbers, only extract complete and valid phone numbers that you can read with high confidence. Leave fields empty if the information is not clearly visible or if you're uncertain. Don't change the phone number format, just extract it as is and remove white spaces. Phone numbers might be written with spaces, dashes, dots, etc.

The JSON output MUST be complete and valid. Do not wait for further instructions or confirmation. Do not include any additional text or comments in the JSON output.

Present only the final JSON result as your output.`

const ActionSchema = z.object({
	base64ImageString: z.string(),
	eventId: z.string(),
})

export async function action({request}: Route.ActionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: ActionSchema.superRefine(async (data, ctx) => {
			const event = await prisma.event.findUnique({
				where: {
					id: data.eventId,
					clientId: client.id,
				},
			})
			if (!event) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Event not found',
					path: [''],
				})
				return z.NEVER
			}
			return data
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return getData({
			status: 'error',
			matches: [],
			result: submission.reply(),
		})
	}

	const {base64ImageString, eventId} = submission.value

	const imageData = await extractJSONFromBase64Image<
		z.infer<typeof ResponseDataSchema>
	>(base64ImageString, {
		prompt: PROMPT,
		schema: ResponseDataSchema,
	})
	const firstName = imageData?.firstName
	const lastName = imageData?.lastName
	const companyName = imageData?.companyName
	const companyPosition = imageData?.companyPosition
	const email = imageData?.email?.trim()?.toLowerCase() || undefined
	const phoneNumber = imageData?.phoneNumber?.trim()?.toLowerCase() || undefined

	if (firstName && lastName) {
		const {enrichment, run} = await prisma.$transaction(async tx => {
			const enrichment = await tx.enrichment.create({
				data: {
					eventId,
					firstName,
					lastName,
					companyName,
					companyPosition,
					email,
					phone: phoneNumber,
					guestScan: {
						create: {
							userId: user.id,
							scannedAt: new Date(),
						},
					},
				},
				select: {id: true},
			})
			const run = await enrichTask.trigger({
				fields: {
					firstName,
					lastName,
					companyName,
					companyPosition,
					email,
					phoneNumber,
				},
				clientId: client.id,
				userId: user.id,
				enrichmentId: enrichment.id,
			})
			return {enrichment, run}
		})
		const accessToken = run
			? await auth.createPublicToken({
					scopes: {read: {runs: [run.id]}},
				})
			: null
		const searchParams = new URLSearchParams({
			accessToken: accessToken ?? '',
			runId: run.id,
		})
		return data({
			status: 'success',
			data: imageData,
			redirectTo: `/events/${eventId}/guests/enrichments/${enrichment.id}?${searchParams.toString()}`,
		} as const)
	} else {
		return await getData({
			status: 'error',
			statusCode: 400,
			data: imageData,
		})
	}
}
