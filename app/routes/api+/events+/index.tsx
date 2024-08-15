import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export const loader = defineLoader(async ({request}) => {
	const {client} = await requireUser(request)
	const events = await prisma.event.findMany({
		where: {clientId: client.id},
		select: {
			id: true,
			title: true,
		},
		orderBy: {startDate: 'desc'},
	})
	return data({events})
})
