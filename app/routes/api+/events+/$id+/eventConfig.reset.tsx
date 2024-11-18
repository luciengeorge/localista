import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'

export async function action({request, params}: ActionFunctionArgs) {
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

	return await redirectWithToast(`/events/p/${eventId}`, {
		status: 'success',
		title: 'Your event configuration was successfully reset!',
		description: 'Sometimes its best to start from scratch!',
	})
}
