import {invariantResponse} from '@epic-web/invariant'
import {getUser} from '../auth/auth.server.ts'
import {CLIENT_STORAGE_KEY, clientStorage} from '../cookies/client.server.ts'
import {prisma} from '../data/db.server.ts'

export const CLIENT_NOT_FOUND = 'client_not_found'
export const IPAG_BUSINESS_SCHOOL_CLIENT_SLUG = 'ipag-business-school'

export async function getClient(request: Request) {
	const {user} = await getUser(request)
	if (!user) return null

	const clientSession = await clientStorage.getSession(
		request.headers.get('cookie'),
	)
	const clientId = clientSession.get(CLIENT_STORAGE_KEY)
	if (user.admin && clientId) {
		const client = await prisma.client.findUnique({
			where: {id: clientId},
			select: {
				id: true,
				slug: true,
				name: true,
				domains: {select: {domain: true}},
			},
		})
		return client
	}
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
