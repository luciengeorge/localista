import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const loader = defineLoader(async ({request}) => {
	const {client} = await requireUser(request)

	const contacts = await prisma.contact.findMany({
		where: {
			client: {
				id: client.id,
			},
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
		},
	})

	return data({contacts})
})
