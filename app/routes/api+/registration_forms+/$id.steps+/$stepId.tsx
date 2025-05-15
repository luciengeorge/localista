import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import type {Route} from './+types/$stepId'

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
	await validatePostRequest(request)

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

	await prisma.formStep
		.delete({
			where: {
				id: step.id,
			},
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
						description: 'Failed to remove step',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Step removed successfully',
		},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Step removed successfully',
			}),
		},
	)
}
