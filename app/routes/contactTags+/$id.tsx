import {invariantResponse} from '@epic-web/invariant'
import {
	json,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/contacts')
}

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const contactTagId = params.id
	invariantResponse(contactTagId, 'Contact Tag ID is required', {status: 400})
	await validatePostRequest(request)

	try {
		await prisma.contactTag.delete({
			where: {id: contactTagId},
		})
	} catch {
		throw json(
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
	return json(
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
}
