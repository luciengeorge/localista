import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {CustomFieldDataType, FieldType} from '@prisma/client'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {string, z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

export const NewFieldSchema = z.object({
	name: string(),
	type: z.nativeEnum(FieldType),
	label: z.string(),
	placeholder: z.string().optional(),
	customFieldId: z.string().optional(),
	customFieldType: z.nativeEnum(CustomFieldDataType).optional(),
	required: z
		.union([z.literal('on'), z.literal('off')])
		.default('off')
		.transform(value => value === 'on')
		.pipe(z.boolean()), // Ensures type is strictly boolean
	labelHidden: z
		.union([z.literal('on'), z.literal('off')])
		.default('off')
		.transform(value => value === 'on')
		.pipe(z.boolean()),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)
		const {id: registrationFormId, stepId} = params
		invariantResponse(registrationFormId, 'Registration Form ID is required', {
			status: 400,
		})
		invariantResponse(stepId, 'Step ID is required', {
			status: 400,
		})
		const formData = await validatePostRequest(request)
		console.log({formData})

		const step = await prisma.formStep.findUnique({
			where: {
				id: stepId,
				form: {id: registrationFormId, event: {clientId}},
			},
			select: {
				id: true,
				fields: {
					select: {
						id: true,
					},
				},
			},
		})

		invariantResponse(step, 'Form step not found', {
			status: 404,
		})
		const submission = parseWithZod(formData, {schema: NewFieldSchema})

		if (submission.status !== 'success') {
			console.log(JSON.stringify(submission.reply()))
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {description: 'Invalid form data'},
			})
		}

		const order = step.fields.length + 1

		const fieldData = submission.value

		await prisma.formField.create({
			data: {
				stepId: step.id,
				order: order,
				...fieldData,
			},
		})

		return data(
			{
				status: 'success',
				result: 'Field created successfully',
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Field created successfully',
				}),
			},
		)
	} catch (err) {
		return await getData({
			status: 'error',
			error: err,
			toast: {description: 'Error creating field'},
		})
	}
}
