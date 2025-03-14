import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import type {ShouldRevalidateFunction} from '@remix-run/react'
import {Outlet} from '@remix-run/react'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export const shouldRevalidate: ShouldRevalidateFunction = () => true

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)

	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {id, clientId: client.id},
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
			contactTags: {
				select: {
					id: true,
					tag: {
						select: {
							id: true,
							name: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	return {contact}
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	const contact = await prisma.contact
		.delete({
			where: {id, clientId: client.id},
			select: {image: {select: {cloudflareId: true}}},
		})
		.catch(async () => {
			throw await redirectWithToast('/contacts', {
				status: 'error',
				description: 'Failed to delete the contact',
			})
		})

	void deleteCloudflareImageTask.trigger({
		cloudflareImageId: contact.image?.cloudflareId,
	})

	return await redirectWithToast('/contacts', {
		status: 'success',
		description: 'The contact has been successfully deleted',
	})
}

export default function Contact() {
	return <Outlet />
}
