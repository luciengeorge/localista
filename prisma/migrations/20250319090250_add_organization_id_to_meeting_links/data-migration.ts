import {z} from 'zod'
import {prisma} from '~/utils/data/db.server'

const HubspotExtraAuthSchema = z
	.object({
		portalId: z.number(),
	})
	.passthrough()

async function main() {
	const connections = await prisma.connection.findMany({
		where: {
			providerName: 'hubspot',
		},
		select: {
			id: true,
			extra: true,
		},
	})

	for (const connection of connections) {
		const connectionExtra = HubspotExtraAuthSchema.safeParse(connection.extra)
		if (!connectionExtra.success) {
			continue
		}
		const organizationId = connectionExtra.data.portalId.toString()

		await prisma.meetingLink.updateMany({
			where: {
				connectionId: connection.id,
			},
			data: {
				organizationId,
			},
		})
	}
}

main()
	.catch(async e => {
		console.error(e)
		process.exit(1)
	})
	.finally(async () => {
		await prisma.$disconnect()
	})
