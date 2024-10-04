import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'
import {sendEmailTask} from './send_email_task'

export const launchCampaignTask = task({
	id: 'launch-campaign',
	run: async ({eventId, userId}: {eventId: string; userId: string}) => {
		const event = await prisma.event.findUnique({
			where: {id: eventId},
			select: {
				id: true,
				title: true,
				description: true,
				startDate: true,
				endDate: true,
				client: {
					select: {
						slug: true,
					},
				},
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
						communications: {
							select: {
								id: true,
								template: {
									select: {
										subject: true,
										body: true,
										rawBody: true,
										previewText: true,
										type: true,
									},
								},
							},
						},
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

		if (!event) return

		void sendEmailTask.batchTrigger(
			event.guests.map(guest => ({
				payload: {
					event,
					guest,
					userId,
				},
			})),
		)
	},
})
