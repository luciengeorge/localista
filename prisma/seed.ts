import {Usage} from '@prisma/client'
import bcrypt from 'bcryptjs'
import {prisma} from '~/utils/db.server'
import {updateFontInfos} from './updateFontInfos'

async function seed() {
	const email = 'lucien@localista.club'
	const firstName = 'Lucien'
	const lastName = 'George'

	const client =
		(await prisma.client.findFirst()) ||
		(await prisma.client.create({
			data: {
				name: 'Localista',
				slug: 'localista',
				numberOfEvents: '1-5',
				teamSize: '1-3',
				usage: Usage.TEAM,
				domains: {create: {domain: 'localista.club'}},
			},
		}))

	const hashedPassword = await bcrypt.hash('Lucien95', 10)
	await prisma.user.deleteMany().catch(e => console.warn(e))
	await prisma.user.create({
		data: {
			email,
			firstName: firstName,
			lastName: lastName,
			role: 'founder',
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

	await updateFontInfos()

	console.log(`Database has been seeded. 🌱`)
}

seed()
	.catch(e => {
		console.error(e)
		process.exit(1)
	})
	.finally(async () => {
		await prisma.$disconnect()
	})
