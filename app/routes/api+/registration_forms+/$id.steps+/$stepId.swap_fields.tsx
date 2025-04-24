import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'
import type {Route} from './+types/$stepId.swap_fields'

export const SwapFieldsSchema = z.object({
	sourceOrder: z.number(),
	targetOrder: z.number(),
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

		const submission = parseWithZod(formData, {schema: SwapFieldsSchema})

		if (submission.status !== 'success')
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {description: 'Invalid form data'},
			})

		const {sourceOrder, targetOrder} = submission.value
		await prisma.$transaction(async function (ctx) {
			const tempOrder = -1

			await ctx.formField.update({
				where: {
					stepId_order: {
						stepId,
						order: sourceOrder,
					},
				},
				data: {order: tempOrder},
			})

			await ctx.formField.update({
				where: {
					stepId_order: {
						stepId,
						order: targetOrder,
					},
				},
				data: {order: sourceOrder},
			})

			await ctx.formField.update({
				where: {
					stepId_order: {
						stepId,
						order: tempOrder,
					},
				},
				data: {order: targetOrder},
			})
		})

		return data(
			{
				status: 'success',
				result: 'Field moved successfully',
			},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Field moved successfully',
				}),
			},
		)
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			error,
			toast: {description: 'Error moving field'},
		})
	}
}
