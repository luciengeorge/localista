import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id.end'

export async function action({request, params}: Route.ActionArgs) {
	const {
		user: {id: userId},
	} = await requireUser(request)
	await validatePostRequest(request)

	const guestConversationId = params.id
	invariantResponse(guestConversationId, 'conversation id is required', {
		status: 400,
	})

	const guestConversation = await prisma.guestConversation.findFirst({
		where: {id: guestConversationId, userId},
		select: {
			id: true,
			guest: {
				select: {
					contact: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
				},
			},
		},
	})

	if (!guestConversation) {
		return data(
			{
				status: 'error',
				result: 'Guest conversation not found',
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					description: `Error creating guest conversation`,
				}),
			},
		)
	}

	await prisma.guestConversation.update({
		where: {
			id: guestConversationId,
		},
		data: {
			endedAt: new Date(),
		},
	})

	return data(
		{
			status: 'success',
			result: 'Guest conversation ended',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `Conversation with ${guestConversation.guest.contact.firstName} ${guestConversation.guest.contact.lastName} ended!`,
			}),
		},
	)
}
