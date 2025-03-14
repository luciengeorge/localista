import {invariantResponse} from '@epic-web/invariant'
import {data, type ActionFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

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
				termsConsentUrl: null,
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
						description: "Failed to remove T&C's consent box",
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
			result: "T&C's consent box removed successfully",
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: "T&C's consent box removed successfully",
			}),
		},
	)
}
