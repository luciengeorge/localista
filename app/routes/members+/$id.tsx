import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {capitalCase} from 'change-case'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	await validatePostRequest(request)

	const id = params.id
	invariantResponse(id, 'ID is required', {status: 400})

	try {
		const groupMember = await prisma.groupMember.delete({
			where: {id},
			select: {
				group: {
					select: {
						id: true,
						name: true,
					},
				},
				contact: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
			},
		})
		const fullname = capitalCase(
			`${groupMember.contact.firstName} ${groupMember.contact.lastName}`,
		)

		return await redirectWithToast(`/groups/${groupMember.group.id}`, {
			status: 'success',
			title: 'Group member removed',
			description: `${fullname} has been removed from ${groupMember.group.name}.`,
		})
	} catch {
		const referer = request.headers.get('Referer')
		const refererUrl = referer ? new URL(referer) : null
		const redirectTo = refererUrl?.pathname?.match(/^\/groups\/\w+$/)
			? refererUrl.pathname
			: '/groups'
		const safeRedirectTo = safeRedirect(redirectTo, '/groups')
		throw await redirectWithToast(safeRedirectTo, {
			status: 'error',
			description: 'Failed to remove group member',
		})
	}
}
