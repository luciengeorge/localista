import {parseWithZod} from '@conform-to/zod'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
	redirect,
} from '@remix-run/node'
import {z} from 'zod'

import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'
import {StringToJSONSchema} from '~/utils/zod'

export const BulkDeleteGuestsSchema = z.object({
	selectedGuestIds: StringToJSONSchema.pipe(z.array(z.string())),
})

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	return redirect('/events')
})

export const action = defineAction(async ({request}) => {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: BulkDeleteGuestsSchema})
	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Invalid request body',
				}),
			},
		)
	}
	const {selectedGuestIds} = submission.value
	console.log(selectedGuestIds)

	await prisma.guest
		.deleteMany({
			where: {
				id: {
					in: selectedGuestIds,
				},
			},
		})
		.catch(async () => {
			return json(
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

	return json(
		{
			status: 'success',
		} as const,
		{
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				description: 'Guests removed from event.',
			}),
		},
	)
})
