import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {capitalCase} from 'change-case'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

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

		await redirectWithToast(`/groups/${groupMember.group.id}`, {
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
		throw await redirectWithToast(redirectTo, {
			status: 'error',
			description: 'Failed to remove group member',
		})
	}
}
