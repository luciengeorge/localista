import {Channel, TemplateType} from '@prisma/client'
import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'
import {sendEmailTask} from './send_email_task'

export const launchCampaignTask = task({
	id: 'launch-campaign',
	run: async ({eventId}: {eventId: string}) => {
		const event = await prisma.event.findMany({
			where: {id: eventId},
			select: {
				title: true,
				description: true,
				startDate: true,
				endDate: true,
				address: {
					select: {
						street: true,
						street2: true,
						city: true,
						state: true,
						postalCode: true,
						country: true,
					},
				},
				guests: {
					select: {
						id: true,
						channel: true,
						contact: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								email: true,
							},
						},
					},
				},
			},
		})

		const template = await prisma.template.findUnique({
			where: {
				eventId_type_channel: {
					eventId,
					type: TemplateType.INVITATION,
					channel: Channel.EMAIL,
				},
			},
			select: {
				body: true,
				subject: true,
				previewText: true,
			},
		})

		if (!event || !template) return

		void sendEmailTask.batchTrigger({
			payload: event.guests.map(guest => ({
				guest,
				template,
			})),
		})
	},
})
