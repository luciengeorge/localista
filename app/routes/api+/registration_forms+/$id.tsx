import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/$id'

export const EditFormSchema = z.object({
	redirectTo: z.string().nullable().optional(),
	submitButtonText: z
		.string()
		.nullable()
		.optional()
		.transform(v => v || null),
})

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: registrationFormId} = params
	invariantResponse(registrationFormId, 'Registration form ID is required', {
		status: 400,
	})
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {schema: EditFormSchema})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Failed to update form',
				}),
			},
		)
	}

	const {redirectTo, submitButtonText} = submission.value

	await prisma.registrationForm
		.update({
			where: {
				id: registrationFormId,
				event: {clientId},
			},
			data: {
				redirectTo,
				submitButtonText,
			},
		})
		.catch(async err => {
			throw data(
				{
					status: 'error',
					result: err.message,
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Failed to update form',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Form updated successfully',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Form updated successfully',
			}),
		},
	)
}
