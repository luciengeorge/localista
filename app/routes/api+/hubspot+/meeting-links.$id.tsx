import {HUBSPOT_PROVIDER_NAME} from '@/components/provider-connection-form'
import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import type {Route} from './+types/meeting-links.$id'

export async function action({request, params}: Route.ActionArgs) {
	const {id: meetingLinkId} = params
	invariantResponse(meetingLinkId, 'Bad request', {status: 400})

	const {user, client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.meetingLink
		.delete({
			where: {
				id: meetingLinkId,
				userId: user.id,
				connection: {
					clientId: client.id,
					providerName: HUBSPOT_PROVIDER_NAME,
				},
			},
		})
		.catch(async () => {
			return data(
				{status: 'error', message: 'Failed to remove meeting link'} as const,
				{
					headers: await createToastHeaders({
						title: 'Failed to remove meeting link',
						description:
							'The meeting link has not been removed from your account',
						status: 'error',
					}),
				},
			)
		})

	return data({status: 'success'} as const, {
		headers: await createToastHeaders({
			title: 'Meeting link removed',
			description: 'The meeting link has been removed from your account',
			status: 'success',
		}),
	})
}
