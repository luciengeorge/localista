import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import type {Route} from './+types/$id'

export async function action({request, params}: Route.ActionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: registrationFormId} = params
	invariantResponse(registrationFormId, 'Registration form ID is required', {
		status: 400,
	})
	await validatePostRequest(request)

	await prisma.registrationForm
		.update({
			where: {
				id: registrationFormId,
				event: {clientId},
			},
			data: {
				marketingConsentUrl: null,
				marketingConsentText: null,
				marketingConsentRequired: false,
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
						description: 'Failed to remove marketing consent box',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Marketing consent box removed successfully',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Marketing consent box removed successfully',
			}),
		},
	)
}
