import {invariantResponse} from '@epic-web/invariant'
import {
	json,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	await requireUser(request)
	await requireClient(request)

	const contact = await prisma.contact.findUnique({
		where: {id},
		omit: {createdAt: true, updatedAt: true, clientId: true, accountId: true},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	return json({contact})
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	await requireUser(request)
	const client = await requireClient(request)

	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	await prisma.contact
		.delete({where: {id, clientId: client.id}})
		.catch(async () => {
			throw await redirectWithToast('/contacts', {
				status: 'error',
				description: 'Failed to delete the contact',
			})
		})

	return await redirectWithToast('/contacts', {
		status: 'success',
		description: 'The contact has been successfully deleted',
	})
}
