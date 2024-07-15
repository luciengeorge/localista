import {json, type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

export async function loader({request}: LoaderFunctionArgs) {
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

	return json({contacts})
}
