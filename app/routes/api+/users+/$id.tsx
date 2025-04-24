import {redirect} from 'react-router'
import {requireUser} from '~/utils/auth/auth.server'

import {invariantResponse} from '@epic-web/invariant'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/$id'

export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)
	return redirect('/settings/members')
}

export async function action({request, params}: Route.ActionArgs) {
	await requireUser(request)
	await validatePostRequest(request)
	const userId = params.id
	invariantResponse(userId, 'User ID is required', {status: 400})

	const user = await prisma.user
		.delete({
			where: {id: userId},
			select: {
				firstName: true,
				lastName: true,
			},
		})
		.catch(async () => {
			throw await redirectWithToast('/settings/members', {
				title: 'User not found',
				description: 'Could not delete user',
				status: 'error',
			})
		})
	return await redirectWithToast('/settings/members', {
		title: 'Revoked access successfully',
		description: `${user.firstName} ${user.lastName} is no longer a member of your organization`,
		status: 'success',
	})
}
