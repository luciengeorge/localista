import {parse} from 'tldts'
import {prisma} from './db.server.ts'

export const NOT_FOUND_STATUS = 'client_not_found'

export async function getClient(request: Request) {
	const url = parse(request.url)
	if (url.hostname === 'localhost') {
		return await prisma.client.findFirst({
			select: {
				id: true,
				slug: true,
				name: true,
				domains: {select: {domain: true}},
			},
		})
	}

	const subdomain = url.subdomain
	if (!subdomain) {
		return null
	}

	return await prisma.client.findUnique({
		where: {slug: subdomain},
		select: {
			id: true,
			slug: true,
			name: true,
			domains: {select: {domain: true}},
		},
	})
}

export async function requireClient(request: Request) {
	const client = await getClient(request)
	if (!client) {
		throw new Response(NOT_FOUND_STATUS, {status: 404})
	}

	return client
}
