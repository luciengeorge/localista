import {logger, task} from '@trigger.dev/sdk/v3'
import {convert} from 'html-to-text'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email_engine.server'

export const stressTestTask = task({
	id: 'stress-test',
	run: async ({index}: {index: number}) => {
		try {
			logger.info('Stress test task', {index})
			const client = await prisma.client.findUnique({
				where: {
					slug: 'localista',
				},
				include: {
					defaultEmailAccount: true,
				},
			})
			if (!client || !client.defaultEmailAccount) {
				logger.error('Client not found')
				return
			}

			const response = await sendEmail({
				to: {
					name: `Lucien George`.trim(),
					address: 'luciengeorge95@gmail.com',
				},
				from: {
					name: 'Lucien George',
					address: client.defaultEmailAccount.email,
				},
				subject: `Stress test #${index + 1}`,
				previewText: `Email #${index + 1}`,
				html: `<h1>Email #${index + 1}</h1><img src="https://www.dropbox.com/scl/fi/yfvc3fzksa8qpv9s9a0p0/Screenshot_2024-12-08_at_11.44.05-removebg-preview-1.png?rlkey=is8m7qx67r5qgp8pysvehtfx7&amp;st=goak2izh&amp;dl=0&amp;raw=1" width="292" height="74.10271903323263" data-alignment="center"><p style="text-align: center">Cher(e) <span data-type="variable" data-id="firstName">firstName</span>,</p><p style="text-align: center">Nous vous présentons nos excuses pour la quantité inattendue d’e-mails envoyés concernant notre prochain événement.</p><p style="text-align: center">En raison d’un problème technique de notre prestataire, vous avez reçu plus de messages que prévu.</p><p style="text-align: center">Nous sommes désolés pour ce désagrément et vous remercions pour votre patience et votre compréhension.</p><p style="text-align: center"><span><strong>Clément, Lionel, Dimitri et Parysatis</strong></span></p>`,
				accountId: client.defaultEmailAccount.accountId,
				text: convert(
					`<h1>Email #${index + 1}</h1><img src="https://www.dropbox.com/scl/fi/yfvc3fzksa8qpv9s9a0p0/Screenshot_2024-12-08_at_11.44.05-removebg-preview-1.png?rlkey=is8m7qx67r5qgp8pysvehtfx7&amp;st=goak2izh&amp;dl=0&amp;raw=1" width="292" height="74.10271903323263" data-alignment="center"><p style="text-align: center">Cher(e) <span data-type="variable" data-id="firstName">firstName</span>,</p><p style="text-align: center">Nous vous présentons nos excuses pour la quantité inattendue d’e-mails envoyés concernant notre prochain événement.</p><p style="text-align: center">En raison d’un problème technique de notre prestataire, vous avez reçu plus de messages que prévu.</p><p style="text-align: center">Nous sommes désolés pour ce désagrément et vous remercions pour votre patience et votre compréhension.</p><p style="text-align: center"><span><strong>Clément, Lionel, Dimitri et Parysatis</strong></span></p>`,
				),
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
