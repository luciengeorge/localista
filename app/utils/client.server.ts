import {invariantResponse} from '@epic-web/invariant'
import {getUser} from './auth.server.ts'
import {prisma} from './db.server.ts'

export const CLIENT_NOT_FOUND = 'client_not_found'

export async function getClient(request: Request) {
	const user = await getUser(request)
	console.log(user)
	return user
		? await prisma.client.findUnique({
				where: {id: user.client.id},
				select: {
					id: true,
					slug: true,
					name: true,
					domains: {select: {domain: true}},
				},
			})
		: null
}

export async function requireClient(request: Request) {
	const client = await getClient(request)
	invariantResponse(client, CLIENT_NOT_FOUND, {status: 404})

	return client
}
