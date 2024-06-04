import {invariantResponse} from '@epic-web/invariant'
import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {prisma} from '~/utils/db.server'
import {ContactForm, action} from './__contact_form'

export {action}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireClient(request)
	await requireUser(request)

	const {id} = params
	console.log(id)
	invariantResponse(id, 'Contact ID is required', {status: 400})
	const contact = await prisma.contact.findUnique({
		where: {id},
		omit: {createdAt: true, updatedAt: true, clientId: true, accountId: true},
		include: {
			contactCustomFields: {
				select: {
					id: true,
					customFieldId: true,
					value: true,
				},
			},
		},
	})
	invariantResponse(contact, 'Not Found', {status: 404})

	return json({contact})
}

export default function EditContact() {
	const {contact} = useLoaderData<typeof loader>()

	return <ContactForm contact={contact} />
}
