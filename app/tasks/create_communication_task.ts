import {type Channel, type TemplateType} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'

type CreateCommunicationTaskParams = {
	guestId: string
	channel: Channel
	type: TemplateType
	templateId: string
}

export const createCommunicationTask = task({
	id: 'create-communication-task',
	run: async (payload: CreateCommunicationTaskParams) => {
		await prisma.communication.upsert({
			where: {
				guestId_channel_type: {
					guestId: payload.guestId,
					channel: payload.channel,
					type: payload.type,
				},
			},
			create: payload,
			update: payload,
		})
	},
})
