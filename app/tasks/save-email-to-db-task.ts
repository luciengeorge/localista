import {EmailStatus} from '@prisma/client'
import {logger, task} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {
	getEmailInfo,
	searchMessages,
} from '~/utils/communication/email-engine/helpers.server'
import {prisma} from '~/utils/data/db.server'

export const saveEmailToDbTask = task({
	id: 'save-email-to-db',
	retry: {
		maxAttempts: 10,
		factor: 1.8,
	},
	run: async ({
		messageId,
		accountId,
		test = false,
	}: {
		messageId: string
		accountId: string
		test?: boolean
	}) => {
		try {
			const response = await searchMessages({messageId, accountId})
			const email = response.messages[0]

			if (!email) {
				throw new Error(
					`Failed retrieving email with id ${messageId} from account ${accountId}`,
					{
						cause: response,
					},
				)
			}

			const emailAccount = await prisma.emailAccount.findUnique({
				where: {
					accountId,
				},
				select: {id: true},
			})
			if (!emailAccount) {
				throw new Error(`Failed retrieving email account with id ${accountId}`)
			}

			const data = {
				emailEngineId: email.id,
				uid: email.uid,
				emailId: email.emailId,
				threadId: email.threadId,
				sentAt: email.date,
				subject: email.subject,
				from: email.from,
				replyTo: email.replyTo ?? [],
				to: email.to,
				cc: email.cc,
				bcc: email.bcc,
				messageId: email.messageId,
				textId: email.text.id,
				emailAccountId: emailAccount.id,
				test,
				status: EmailStatus.SENT,
			}

			const emailRecord = await prisma.email.upsert({
				where: {
					messageId: email.messageId,
				},
				create: data,
				update: data,
				select: {id: true},
			})

			const messageDetails = await getEmailInfo({
				accountId,
				messageId: email.id,
			})

			const communicationId = messageDetails?.headers['x-communication-id']
			if (!communicationId) {
				logger.error(
					'Communication ID not attached to email. Communication update skipped.',
					{email: messageDetails},
				)
				return
			}
			const parsedCommunicationId = z
				.array(z.string())
				.safeParse(communicationId)
			if (!parsedCommunicationId.success) {
				throw new Error(parsedCommunicationId.error.errors.join(','))
			}

			await prisma.communication.update({
				where: {
					id: parsedCommunicationId.data[0],
				},
				data: {
					messageId: emailRecord.id,
				},
			})
		} catch (error) {
			sendAppsignalError(error)
			throw error
		}
	},
})
