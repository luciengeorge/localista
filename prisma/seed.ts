import bcrypt from 'bcryptjs'
import {prisma} from '~/utils/db.server'

async function seed() {
	const email = 'lucien@localista.club'
	const name = 'Lucien George'
	const client =
		(await prisma.client.findFirst()) ||
		(await prisma.client.create({
			data: {
				name: 'Localista',
				slug: 'localista',
				domains: {create: {domain: 'localista.club'}},
			},
		}))

	const hashedPassword = await bcrypt.hash('Lucien95', 10)
	await prisma.user.deleteMany().catch(e => console.warn(e))
	await prisma.user.create({
		data: {
			email,
			name,
			client: {
				connect: {
					id: client?.id,
				},
			},
			password: {
				create: {
					hash: hashedPassword,
				},
			},
		},
	})

	console.log(`Database has been seeded. 🌱`)
}

seed()
	// .catch(e => {
	// 	console.error(e)
	// 	process.exit(1)
	// })
	.finally(async () => {
		await prisma.$disconnect()
	})
