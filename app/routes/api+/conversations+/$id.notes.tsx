import {parseWithZod} from '@conform-to/zod'
import {data} from 'react-router'
import {z} from 'zod'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id.notes'

const GuestConversationNoteSchema = z.object({
	guestConversationId: z.string().min(1, 'Guest Conversation ID is required'),
	body: z.string().min(1, 'Note body is required'),
})

export async function action({request}: Route.ActionArgs) {
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: GuestConversationNoteSchema,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {guestConversationId, body} = submission.value

	try {
		await prisma.guestConversationNote.create({
			data: {
				guestConversationId,
				body,
			},
		})

		return data(
			{status: 'success', result: {success: 'Note created'}},
			{
				headers: await createToastHeaders({
					status: 'success',
					description: 'Your note has been added to the guest conversation.',
				}),
			},
		)
	} catch (e) {
		throw data(
			{
				status: 'error',
				result: submission.reply({formErrors: ['Error saving note']}),
			},
			{
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: e instanceof Error ? e.message : 'Error saving note',
					title: 'Error',
				}),
			},
		)
	}
}
