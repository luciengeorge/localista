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
	await validatePostRequest(request)

	const {id: workshopId} = params

	const workshop = prisma.workshop.findUnique({
		where: {
			id: workshopId,
			event: {clientId},
		},
	})

	invariantResponse(workshop, 'Workshop not found', {status: 404})

	await prisma.workshop.delete({where: {id: workshopId}}).catch(async () => {
		return data(
			{
				status: 'error',
				result: 'Error deleting workshop',
			},
			{
				headers: await createToastHeaders({
					status: 'error',
					description: `Error deleting workshop`,
				}),
			},
		)
	})

	return data(
		{
			status: 'success',
			result: 'Workshop deleted',
		},
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `Workshop deleted`,
			}),
		},
	)
}
