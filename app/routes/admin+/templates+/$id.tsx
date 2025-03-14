import {invariantResponse} from '@epic-web/invariant'
import {redirect} from '@remix-run/node'

import {type ActionFunctionArgs} from '@remix-run/node'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'

export async function loader() {
	return redirect('/admin/templates')
}

export async function action({params}: ActionFunctionArgs) {
	const templateId = params.id
	invariantResponse(templateId, 'Template ID is required', {status: 400})

	await prisma.template
		.delete({
			where: {id: templateId},
		})
		.catch(async () => {
			throw await redirectWithToast('/admin/templates', {
				status: 'error',
				title: 'Error',
				description: 'Failed to delete template',
			})
		})
	return await redirectWithToast('/admin/templates', {
		status: 'success',
		title: 'Success',
		description: 'Template deleted successfully',
	})
}
