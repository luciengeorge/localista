import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {getData} from '@/utils/web-http/response.server'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {string, z} from 'zod'
import {CustomFieldDataType, FieldType} from '~/prisma/client'
import type {Route} from './+types/$stepId.fields'

export const FieldSchema = z.object({
	name: string(),
	type: z.nativeEnum(FieldType),
	label: z.string(),
	placeholder: z
		.string()
		.optional()
		.transform(value => value || ''),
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

export async function action({request, params}: Route.ActionArgs) {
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
		const submission = parseWithZod(formData, {schema: FieldSchema})

		if (submission.status !== 'success') {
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
