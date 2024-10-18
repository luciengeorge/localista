import {prisma} from '~/utils/db.server'

async function seed() {
	// TODO map FontSource Font Infos to db
}

seed()
	.catch(e => {
		console.error(e)
		process.exit(1)
	})
	.finally(async () => {
		await prisma.$disconnect()
	})
