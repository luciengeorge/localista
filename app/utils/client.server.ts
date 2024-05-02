import {prisma} from './db.server'

export async function getClient() {
	return await prisma.client.findUnique({
		where: {host: 'dior'},
		select: {id: true},
	})
}
