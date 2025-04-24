import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id.notes.$noteId'

export async function action({request, params}: Route.ActionArgs) {
	await requireUser(request)
	await validatePostRequest(request)
	const noteId = params.noteId
	invariantResponse(noteId, 'Note ID is required', {status: 400})

	await prisma.guestConversationNote
		.delete({
			where: {id: noteId},
		})
		.catch(async () => {
			return data(
				{
					status: 'error',
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: `Error deleting note`,
					}),
				},
			)
		})

	return data(
		{
			status: 'success',
		} as const,
		{
			headers: await createToastHeaders({
				status: 'success',
				description: `Note deleted`,
			}),
		},
	)
}
