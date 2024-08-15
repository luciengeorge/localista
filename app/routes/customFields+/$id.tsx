import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)
	return redirect('/contacts')
})

export const action = defineAction(async ({request, params}) => {
	const id = params.id
	invariantResponse(id, 'No id provided', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.customField
		.delete({
			where: {id, clientId: client.id},
		})
		.catch(async () => {
			throw await redirectWithToast('/contacts', {
				status: 'error',
				description: 'Failed to delete the custom field',
			})
		})

	return await redirectWithToast('/contacts', {
		status: 'success',
		description: 'Custom field deleted successfully',
	})
})
