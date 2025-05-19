import {requireUser} from '@/utils/auth/auth.server'
import {redirectWithToast} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {redirect} from 'react-router'
import type {Route} from './+types/$id'

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)
	return redirect('/settings/members')
}

export async function action({request, params}: Route.ActionArgs) {
	await requireUser(request)
	await validatePostRequest(request)
	const verificationId = params.id
	invariantResponse(verificationId, 'Verification ID is required', {
		status: 400,
	})

	await prisma.verification
		.delete({
			where: {id: verificationId},
		})
		.catch(async () => {
			throw await redirectWithToast('/settings/members', {
				title: 'Invitation not found',
				description: 'Could not delete invitation',
				status: 'error',
			})
		})
	return await redirectWithToast('/settings/members', {
		description: 'Invitation successfully deleted',
		status: 'success',
	})
}
