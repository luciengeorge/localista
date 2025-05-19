import {requireUser} from '@/utils/auth/auth.server'
import {redirectWithToast} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {redirect} from 'react-router'
import type {Route} from './+types/$id'

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)
	return redirect('/contacts')
}

export async function action({request, params}: Route.ActionArgs) {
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
}
