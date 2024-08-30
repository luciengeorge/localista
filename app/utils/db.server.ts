import {remember} from '@epic-web/remember'
import {PrismaClient} from '@prisma/client'
import {withAccelerate} from '@prisma/extension-accelerate'

const prisma = remember('prisma', () => {
	const client = new PrismaClient({
		log: [
			{level: 'query', emit: 'event'},
			{level: 'error', emit: 'stdout'},
			{level: 'warn', emit: 'stdout'},
		],
	}).$extends(withAccelerate())

	client.$connect()
	return client
})

export {prisma}
