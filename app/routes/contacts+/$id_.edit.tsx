import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {ContactForm, action} from './__contact_form'

export {action}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)

	const {id} = params
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const page = searchParams.get('page') || '1'
	const contact = await prisma.contact.findUnique({
		where: {id},
		omit: {createdAt: true, updatedAt: true, accountId: true},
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
								select: {
									id: true,
									customFieldId: true,
									data: true,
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
						select: {
							url: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(contact, 'Not Found', {status: 404})

	return json({contact, page})
}

export default function EditContact() {
	const {contact, page} = useLoaderData<typeof loader>()

	return <ContactForm contact={contact} page={page} />
}
