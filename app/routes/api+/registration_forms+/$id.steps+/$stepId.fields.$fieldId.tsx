import {invariantResponse} from '@epic-web/invariant'
import {FieldType} from '@prisma/client'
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
	required: z
		.any()
		.transform(value => {
			switch (value) {
				case 'on':
					return true
				case 'off':
					return false
				default:
					return undefined
			}
		})
		.optional()
		.default(false)
		.pipe(z.boolean()),
	labelHidden: z
		.any()
		.transform(value => {
			switch (value) {
				case 'on':
					return true
				case 'off':
					return false
				default:
					return undefined
			}
		})
		.optional()
		.default(false)
		.pipe(z.boolean()),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)
		const {id: registrationFormId, stepId, fieldId} = params
		invariantResponse(registrationFormId, 'Registration Form ID is required', {
			status: 400,
		})
		invariantResponse(stepId, 'Step ID is required', {
			status: 400,
		})
		invariantResponse(fieldId, 'Field ID is required', {
			status: 400,
		})
		await validatePostRequest(request)

		const field = await prisma.formField.findUnique({
			where: {
				id: fieldId,
				step: {id: stepId, form: {id: registrationFormId, event: {clientId}}},
			},
			select: {
				id: true,
			},
		})

		invariantResponse(field, 'Form field not found', {
			status: 404,
		})

		await prisma.formField.delete({
			where: {id: fieldId},
		})

		return data(
			{
				status: 'success',
				result: 'Field removed successfully',
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Field removed successfully',
				}),
			},
		)
	} catch (err) {
		return await getData({
			status: 'error',
			error: err,
			toast: {description: 'Error removing field'},
		})
	}
}
