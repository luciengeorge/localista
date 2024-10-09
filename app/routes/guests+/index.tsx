import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	unstable_data as data,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {z} from 'zod'

import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders, redirectWithToast} from '~/utils/toast.server'
import {StringToJSONSchema} from '~/utils/zod'

export const BulkDeleteGuestsSchema = z.object({
	eventId: z.string(),
	selectedGuestIds: StringToJSONSchema.pipe(z.array(z.string())),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/events')
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: BulkDeleteGuestsSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'There was an error processing your request',
				}),
			},
		)
	}
	const {selectedGuestIds, eventId} = submission.value

	await prisma.guest
		.deleteMany({
			where: {
				id: {
					in: selectedGuestIds,
				},
			},
		})
		.catch(async () => {
			return data(
				{
					status: 'error',
					message: 'Failed to delete guests',
				} as const,
				{
					status: 400,
					headers: await createToastHeaders({
						status: 'error',
						description: 'Failed to delete guests',
					}),
				},
			)
		})

	return await redirectWithToast(`/events/${eventId}/guests`, {
		status: 'success',
		description: 'Guests removed from event.',
	})
}
