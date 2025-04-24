import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$stepId.edit'

export const EditFormStepSchema = z.object({
	title: z.preprocess(val => (val === '' ? null : val), z.string().nullish()),
	subTitle: z.preprocess(
		val => (val === '' ? null : val),
		z.string().nullish(),
	),
})

export async function action({request, params}: Route.ActionArgs) {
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
		},
	})

	invariantResponse(step, 'Form step not found', {
		status: 404,
	})

	const submission = parseWithZod(formData, {schema: EditFormStepSchema})

	if (submission.status !== 'success') {
		throw data(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: 'Failed to update step',
				}),
			},
		)
	}

	const updateData = submission.value

	await prisma.formStep
		.update({
			where: {
				id: step.id,
			},
			data: updateData,
		})
		.catch(async err => {
			throw data(
				{
					status: 'error',
					result: err.message,
				},
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Failed to update step',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Step updated successfully',
		},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Step updated successfully',
			}),
		},
	)
}
