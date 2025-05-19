import {requireUser} from '@/utils/auth/auth.server'
import {createToastHeaders} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {parseWithZod} from '@conform-to/zod'
import {data} from 'react-router'
import {z} from 'zod'
import type {Route} from './+types/$id.notes.$noteId.edit'

const GuestConversationNoteSchema = z.object({
	noteId: z.string().min(1, 'Note ID is required'),
	body: z.string().min(1, 'Note body is required'),
})

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: GuestConversationNoteSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {noteId, body} = submission.value

	await prisma.guestConversationNote
		.update({
			where: {id: noteId},
			data: {
				body,
			},
		})
		.catch(async () => {
			return data(
				{
					status: 'error',
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: `Error updating note`,
					}),
				},
			)
		})

	return {
		status: 'success',
	} as const
}
