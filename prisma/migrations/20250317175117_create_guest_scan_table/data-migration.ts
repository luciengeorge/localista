import {prisma} from '~/utils/data/db.server'

async function main() {
	const guests = await prisma.guest.findMany({
		where: {
			capturedAt: {
				not: null,
			},
			capturedById: {
				not: null,
			},
		},
		select: {
			id: true,
			capturedAt: true,
			capturedById: true,
		},
	})

	await prisma.guestScan.createMany({
		data: guests.map(guest => ({
			guestId: guest.id,
			userId: guest.capturedById!,
			scannedAt: guest.capturedAt!,
		})),
	})
}

main()
	.catch(async e => {
		console.error(e)
		process.exit(1)
	})
	.finally(async () => await prisma.$disconnect())
