import {task} from '@trigger.dev/sdk/v3'
import {prisma} from '~/utils/db.server'
import {scheduleEmailTask} from './schedule_email_task'

export const LAUNCH_CAMPAIGN_TASK_ID = 'launch-campaign'

export const launchCampaignTask = task({
	id: LAUNCH_CAMPAIGN_TASK_ID,
	run: async ({eventId, userId}: {eventId: string; userId: string}) => {
		const event = await prisma.event.findUnique({
			where: {id: eventId},
			select: {
				id: true,
				title: true,
				description: true,
				startDate: true,
				endDate: true,
				externalLandingPageUrl: true,
				cancelledAt: true,
				timezone: true,
				client: {
					select: {
						slug: true,
						defaultEmailAccount: {
							select: {
								id: true,
								accountId: true,
								email: true,
								user: {select: {firstName: true, lastName: true}},
							},
						},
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
						rsvp: true,
						token: true,
						communications: {
							select: {
								id: true,
								channel: true,
								messageId: true,
								clickedAt: true,
								template: {
									select: {
										id: true,
										subject: true,
										body: true,
										rawBody: true,
										previewText: true,
										type: true,
										segments: true,
										reference: true,
										relativeness: true,
										timeRelation: true,
										days: true,
										sendAt: true,
									},
								},
							},
							orderBy: {
								template: {
									type: 'asc',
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

		const user = await prisma.user.findUnique({
			where: {id: userId},
			select: {
				id: true,
				firstName: true,
				lastName: true,
				emailAccount: {
					select: {
						email: true,
						accountId: true,
					},
				},
			},
		})

		if (!event || event.cancelledAt) return
		if (!user) return

		await scheduleEmailTask.batchTriggerAndWait(
			event.guests.map(guest => ({
				payload: {
					event,
					guest,
					user,
				},
			})),
		)
	},
})
