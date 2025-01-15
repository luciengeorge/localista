import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {ContactNew} from '~/components/contact_new'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const customFields = await prisma.customField.findMany({
		where: {clientId: client.id},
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
	})
	return {customFields}
}

export default function NewContact() {
	const {customFields} = useLoaderData<typeof loader>()
	return <ContactNew customFields={customFields} />
}
