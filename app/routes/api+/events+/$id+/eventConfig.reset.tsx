import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/eventConfig.reset'

export async function action({request, params}: Route.ActionArgs) {
	const eventId = params.id
	invariantResponse(eventId, 'Event ID Required', {status: 400})

	await validatePostRequest(request)
	const {
		client: {id: clientId},
	} = await requireUser(request)

	const event = prisma.event.findFirst({
		where: {
			id: eventId,
			clientId,
		},
		select: {
			id: true,
		},
	})

	if (!event) {
		return data(
			{status: 'error', result: 'Event not found'},
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Event not found',
				}),
			},
		)
	}

	await prisma.eventConfig
		.delete({
			where: {eventId},
		})
		.catch(async e => {
			throw data(
				{status: 'error', result: e.message},
				{
					status: 500,
					headers: await createToastHeaders({
						status: 'error',
						description: 'Error resetting event config',
					}),
				},
			)
		})

	return data(
		{status: 'success'},
		{
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				description: 'Event page reset to defaults.',
			}),
		},
	)
}
