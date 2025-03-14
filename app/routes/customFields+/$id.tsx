import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	redirect,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/contacts')
}

export async function action({request, params}: ActionFunctionArgs) {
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
