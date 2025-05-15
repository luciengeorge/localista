import {sendEmail} from '@/utils/communication/email-engine/helpers.server'
import {prisma} from '@/utils/data/db.server'
import {logger, task} from '@trigger.dev/sdk/v3'

export const stressTestTask = task({
	id: 'stress-test',
	run: async ({index, to}: {index: number; to: string}) => {
		try {
			logger.info('Stress test task', {index})
			const client = await prisma.client.findUnique({
				where: {
					slug: 'localista',
				},
				include: {
					defaultEmailAccount: {
						include: {
							user: true,
						},
					},
				},
			})
			if (!client || !client.defaultEmailAccount) {
				logger.error('Client not found')
				return
			}

			const response = await sendEmail({
				to: {
					name: to.split('@')[0] ?? '',
					address: to,
				},
				from: {
					name: `${client.defaultEmailAccount.user.firstName} ${client.defaultEmailAccount.user.lastName}`,
					address: client.defaultEmailAccount.email,
				},
				subject: `Stress test #${index + 1}`,
				previewText: `Email #${index + 1}`,
				html: `<h1>Email #${index + 1}</h1>`,
				accountId: client.defaultEmailAccount.accountId,
				text: `Email #${index + 1}`,
			})
			logger.info('sendEmail() response', {response})
			if ('error' in response) {
				logger.error('Email engine sendEmail() responded with an error', {
					error: response.error,
				})
				return
			}
		} catch (error) {
			logger.error('Error', {error})
		}
	},
})
