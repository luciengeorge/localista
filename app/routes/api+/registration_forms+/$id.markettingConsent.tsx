import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export async function action({request, params}: ActionFunctionArgs) {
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
				markettingConsentUrl: null,
				markettingConsentText: null,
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
						description: 'Failed to remove marketting consent box',
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: 'Marketting consent box removed successfully',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: 'Marketting consent box removed successfully',
			}),
		},
	)
}
