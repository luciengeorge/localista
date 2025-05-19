import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {getData} from '@/utils/web-http/response.server'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {FieldSchema} from './$stepId.fields'
import type {Route} from './+types/$stepId.fields.$fieldId.edit'

const EditFieldSchema = FieldSchema.omit({name: true})

export async function action({request, params}: Route.ActionArgs) {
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
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {schema: EditFieldSchema})

		if (submission.status !== 'success')
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {description: 'Invalid form data'},
			})

		const fieldData = submission.value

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

		await prisma.formField.update({
			where: {id: fieldId},
			data: {
				...fieldData,
			},
		})

		return data(
			{
				status: 'success',
				result: 'Field updated successfully',
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Field updated successfully',
				}),
			},
		)
	} catch (err) {
		return await getData({
			status: 'error',
			error: err,
			toast: {description: 'Error updating field'},
		})
	}
}
