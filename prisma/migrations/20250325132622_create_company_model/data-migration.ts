import {prisma} from '~/utils/data/db.server'

async function main() {
	await prisma.$transaction(
		async tx => {
			const contacts = await tx.contact.findMany({
				select: {
					id: true,
					companyName: true,
					company: {
						select: {
							id: true,
							name: true,
						},
					},
				},
				where: {
					companyName: {not: null},
					companyId: null,
				},
			})

			for (const contact of contacts) {
				const companyName = contact.companyName?.toLowerCase()?.trim()
				if (!companyName) {
					console.log(`No company name for contact ${contact.id}`)
					continue
				}

				const company = await tx.company.upsert({
					where: {
						name: companyName,
					},
					update: {},
					create: {
						name: companyName,
					},
					select: {
						id: true,
					},
				})

				await tx.contact.update({
					where: {id: contact.id},
					data: {
						companyId: company.id,
					},
				})
				console.log(`Updated contact ${contact.id} with company ${company.id}`)
			}
		},
		{timeout: 1000 * 60 * 60}, // 1 hour
	)
}

main()
	.catch(async e => {
		console.error(e)
		process.exit(1)
	})
	.finally(async () => {
		await prisma.$disconnect()
	})
