import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const loader = defineLoader(async ({request}) => {
	const {client} = await requireUser(request)
	const groups = await prisma.group.findMany({
		where: {clientId: client.id},
		select: {
			id: true,
			name: true,
		},
		orderBy: {name: 'asc'},
	})
	return data({groups})
})
