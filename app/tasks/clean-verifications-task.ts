import {prisma} from '@/utils/data/db.server'
import {logger, schedules} from '@trigger.dev/sdk/v3'
import {subWeeks} from 'date-fns'

export const cleanVerificationsTask = schedules.task({
	id: 'clean-verifications',
	cron: '0 0 * * *', // every day at midnight
	run: async () => {
		try {
			const result = await prisma.verification.deleteMany({
				where: {
					expiresAt: {
						lt: subWeeks(new Date(), 1),
					},
				},
			})
			logger.info(`Deleted ${result.count} verifications`)
		} catch (error) {
			logger.error('Error cleaning verifications', {error})
			throw error
		}
	},
})
