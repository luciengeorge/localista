import {type Channel} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'

type CreateCommunicationTaskParams = {
	guestId: string
	channel: Channel
	templateId: string
}

export const createCommunicationTask = task({
	id: 'create-communication-task',
	run: async (payload: CreateCommunicationTaskParams) => {
		await prisma.communication.upsert({
			where: {
				guestId_templateId: {
					guestId: payload.guestId,
					templateId: payload.templateId,
				},
			},
			create: payload,
			update: payload,
		})
	},
})
