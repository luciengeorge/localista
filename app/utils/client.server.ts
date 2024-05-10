import {parse} from 'tldts'
import {logout} from './auth.server'
import {prisma} from './db.server'

export async function requireClient(request: Request) {
	const url = parse(request.url)
	if (url.hostname === 'localhost') {
		const client = await prisma.client.findFirst({
			select: {id: true, slug: true, name: true},
		})
		if (!client) {
			throw await logout({request})
		}
		return client
	}

	const subdomain = url.subdomain
	if (!subdomain) {
		throw await logout({request})
	}

	const client = await prisma.client.findUnique({
		where: {slug: subdomain},
		select: {id: true, slug: true, name: true},
	})

	if (!client) {
		throw await logout({request})
	}
	return client
}
