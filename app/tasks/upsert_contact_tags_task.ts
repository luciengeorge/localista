import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'

export interface UpsertContactTagsTaskProps {
	clientId: string
	contactId: string
	tags: string[]
}

export const upsertContactTagsTask = task({
	id: 'upsert-contact-tags',
	run: async (values: UpsertContactTagsTaskProps[]) => {
		await Promise.all(
			values.map(async ({contactId, clientId, tags}) => {
				const dbTags = await Promise.all(
					tags.map(name =>
						prisma.tag.upsert({
							where: {
								clientId_name: {
									clientId,
									name,
								},
							},
							create: {
								clientId,
								name,
							},
							update: {},
						}),
					),
				)

				return prisma.contactTag.createMany({
					data: dbTags.map(tag => ({
						contactId,
						tagId: tag.id,
					})),
					skipDuplicates: true,
				})
			}),
		)
	},
})
