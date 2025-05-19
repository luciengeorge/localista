import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {getData} from '@/utils/web-http/response.server'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import type {Route} from './+types/$stepId.fields.$fieldId'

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
		await validatePostRequest(request)

		const field = await prisma.formField.findUnique({
			where: {
				id: fieldId,
				step: {id: stepId, form: {id: registrationFormId, event: {clientId}}},
			},
			select: {
				id: true,
				order: true,
			},
		})

		invariantResponse(field, 'Form field not found', {
			status: 404,
		})

		await prisma.formField.delete({
			where: {id: fieldId},
		})

		await prisma.formField.updateMany({
			where: {
				stepId,
				order: {gt: field.order},
			},
			data: {
				order: {decrement: 1},
			},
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
