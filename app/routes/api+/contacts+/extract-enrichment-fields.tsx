import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {auth} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {enrichTask} from '~/tasks/enrich-task'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {extractJSONFromBase64Image} from '~/utils/media/ocr/mistral.server'
import {ResponseDataSchema} from '~/utils/media/ocr/schemas.server'
import {getData} from '~/utils/web-http/response.server'

const PROMPT = `You are an expert system designed to parse, analyze, and process text from an image. Your task is to interpret the provided content, identify relevant data patterns, and match them to specific fields. Follow these instructions carefully:

Here is the text content extracted from the image:
<image_text>
{{IMAGE_TEXT}}
</image_text>

Analyze the text content and identify segments/values that might match the following fields:
- firstName
- lastName
- companyName
- email
- phoneNumber

Provide your response as a JSON object with these fields as keys. If a field is not found in the text, OMIT it from the JSON output. Do NOT include any explanations or additional text in your response.

Your entire response should be valid JSON. For example:

{
  "firstName": "John",
  "lastName": "Doe",
  "companyName": "Example Company",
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

export async function action({request}: ActionFunctionArgs) {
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

	const data = await extractJSONFromBase64Image<typeof ResponseDataSchema>(
		base64ImageString,
		{
			prompt: PROMPT,
			schema: ResponseDataSchema,
		},
	)

	const firstName = data?.firstName
	const lastName = data?.lastName
	const companyName = data?.companyName
	const email = data?.email?.trim()?.toLowerCase() || undefined
	const phone = data?.phoneNumber?.trim()?.toLowerCase() || undefined

	if (firstName && lastName) {
		try {
			const {contact, guest, newRecord} = await prisma.$transaction(
				async tx => {
					const contact = email
						? await tx.contact.upsert({
								where: {
									clientId_email: {
										clientId: client.id,
										email,
									},
								},
								create: {
									firstName,
									lastName,
									companyName,
									email,
									phone,
									clientId: client.id,
								},
								update: {},
								select: {id: true, email: true},
							})
						: await tx.contact.create({
								data: {
									firstName,
									lastName,
									companyName,
									phone,
									clientId: client.id,
								},
								select: {id: true},
							})
					const guest = await tx.guest.upsert({
						where: {
							eventId_contactId: {
								contactId: contact.id,
								eventId,
							},
						},
						create: {
							contactId: contact.id,
							eventId,
						},
						update: {},
						select: {
							id: true,
						},
					})
					await tx.guestScan.create({
						data: {guestId: guest.id, userId: user.id, scannedAt: new Date()},
					})
					return {contact, newRecord: !!contact && !email, guest}
				},
			)

			const result = await enrichTask.trigger({
				fields: {
					firstName,
					lastName,
					companyName,
					email,
					phoneNumber: phone,
				},
				clientId: client.id,
				userId: user.id,
				contactId: contact.id,
				guestId: guest.id,
				eventId,
				newRecord,
			})
			const accessToken = result
				? await auth.createPublicToken({
						scopes: {read: {runs: [result.id]}},
					})
				: null
			const searchParams = new URLSearchParams({
				accessToken: accessToken ?? '',
				runId: result.id,
			})
			return await redirectWithToast(
				`/events/${eventId}/guests/${guest.id}/edit?${searchParams.toString()}`,
				{
					status: 'success',
					description: 'Guest scanned successfully',
				},
			)
		} catch (error) {
			sendAppsignalError(error)
			return await getData({
				status: 'error',
				statusCode: 400,
				data,
			})
		}
	} else {
		return await getData({
			status: 'error',
			statusCode: 400,
			data,
		})
	}
}
