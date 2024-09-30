import {invariantResponse} from '@epic-web/invariant'
import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export const loader = defineLoader(async ({request, params}) => {
	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	await requireUser(request)

	const contact = await prisma.contact.findUnique({
		where: {id},
		omit: {createdAt: true, updatedAt: true, clientId: true},
		include: {
			client: {
				select: {
					customFields: {
						select: {
							id: true,
							label: true,
							name: true,
							datatype: true,
							defaultData: true,
							contactCustomFields: {
								where: {contactId: id},
								select: {
									id: true,
									data: true,
									customFieldId: true,
									contactId: true,
								},
							},
						},
					},
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	return data({contact})
})

export const action = defineAction(async ({request, params}) => {
	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const {client} = await requireUser(request)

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
})

export default function Contact() {
	return <Outlet />
}
