import {prisma} from '@/utils/data/db.server'
import {task} from '@trigger.dev/sdk/v3'

export interface UpsertContactTagsTaskProps {
	clientId: string
	contactId: string
	tags: string[]
}

export const upsertContactTagsTask = task({
	id: 'upsert-contact-tags',
	run: async (values: UpsertContactTagsTaskProps[]) => {
		for (const {contactId, clientId, tags} of values) {
			await Promise.all(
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
							contactTags: {
								createMany: {
									data: {
										contactId,
									},
									skipDuplicates: true,
								},
							},
						},
						update: {
							contactTags: {
								createMany: {
									data: {
										contactId,
									},
									skipDuplicates: true,
								},
							},
						},
						select: {
							id: true,
						},
					}),
				),
			)
		}
	},
})
