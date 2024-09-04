import {invariantResponse} from '@epic-web/invariant'
import {unstable_data as data} from '@remix-run/react'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@vercel/remix'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	return redirect('/contacts')
})

export const action = defineAction(async ({request, params}) => {
	await requireUser(request)
	const contactTagId = params.id
	invariantResponse(contactTagId, 'Contact Tag ID is required', {status: 400})
	await validatePostRequest(request)

	try {
		await prisma.contactTag.delete({
			where: {id: contactTagId},
		})
	} catch {
		throw data(
			{
				status: 'error',
				message: 'Failed to delete contact tag',
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					description: 'Failed to delete contact tag',
				}),
			},
		)
	}
	return data(
		{
			status: 'success',
			description: 'Contact tag deleted successfully.',
		},
		{
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				description: 'Tag deleted successfully.',
			}),
		},
	)
})
