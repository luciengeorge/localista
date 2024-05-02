import {prisma} from './db.server'

export async function getClient() {
	const client = await prisma.client.findUnique({
		where: {host: 'dior'},
		select: {id: true},
	})
	return (
		client ||
		(await prisma.client.create({
			data: {host: 'dior', name: 'Dior'},
		}))
	)
}
