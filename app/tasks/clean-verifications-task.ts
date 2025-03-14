import {schedules} from '@trigger.dev/sdk/v3'
import {addWeeks} from 'date-fns'
import {prisma} from '~/utils/db.server'

export const cleanVerificationsTask = schedules.task({
	id: 'clean-verifications',
	cron: '0 0 * * *', // every day at midnight
	run: async () => {
		await prisma.verification.deleteMany({
			where: {
				expiresAt: {
					lt: addWeeks(new Date(), -1),
				},
			},
		})
	},
})
