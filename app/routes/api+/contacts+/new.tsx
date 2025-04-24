import {action} from '~/routes/contacts+/__contact_form'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import type {Route} from './+types/new'
export {action}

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
	return {customFields}
}
