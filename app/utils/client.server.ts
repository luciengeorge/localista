import {parse} from 'tldts'
import {logout} from './auth.server'
import {prisma} from './db.server'

export async function getClient(request: Request) {
	const url = parse(request.url)
	if (url.hostname === 'localhost') {
		return await prisma.client.findFirst({
			select: {id: true, slug: true, name: true},
		})
	}

	const subdomain = url.subdomain
	if (!subdomain) {
		return null
	}

	return await prisma.client.findUnique({
		where: {slug: subdomain},
		select: {id: true, slug: true, name: true},
	})
}

export async function requireClient(request: Request) {
	const client = await getClient(request)
	if (!client) {
		throw await logout({request})
	}

	return client
}
