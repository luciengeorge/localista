import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {ContactNew} from '~/components/contacts/contact_new'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import type {Route} from './+types/new'
export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'new',
}

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

export async function loader({request}: Route.LoaderArgs) {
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
	return {customFields, client}
}

export default function NewContact({loaderData}: Route.ComponentProps) {
	const {customFields} = loaderData
	return <ContactNew customFields={customFields} />
}
