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
				cancelledAt: true,
				guests: {select: {id: true}},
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
					eventId: event.id,
					guestId: guest.id,
					userId: user.id,
				},
			})),
		)
	},
})
