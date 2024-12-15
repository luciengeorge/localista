import {task} from '@trigger.dev/sdk/v3'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {prisma} from '~/utils/db.server'
import {fetchAccount, getEmailInfo} from '~/utils/email_engine.server'

export const saveEmailToDbTask = task({
	id: 'save-email-to-db',
	retry: {
		maxAttempts: 10,
		factor: 1.8,
	},
	run: async ({
		messageId,
		accountId,
		userId,
		test = false,
	}: {
		messageId: string
		accountId: string
		userId: string
		test?: boolean
	}) => {
		try {
			const response = await getEmailInfo({messageId, accountId})
			const email = response.messages[0]

			if (!email) {
				throw new Error(`Failed retrieving email with id ${messageId}`)
			}

			let emailAccount = await prisma.emailAccount.findUnique({
				where: {
					accountId,
				},
				select: {id: true},
			})
			if (!emailAccount) {
				const emailEngineAccount = await fetchAccount(accountId)
				emailAccount = emailEngineAccount
					? await prisma.emailAccount.create({
							data: {
								accountId: emailEngineAccount.account,
								email: emailEngineAccount.email,
								type: emailEngineAccount.type,
								userId,
							},
						})
					: null
			}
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
				replyTo: email.replyTo,
				to: email.to,
				cc: email.cc,
				bcc: email.bcc,
				messageId: email.messageId,
				textId: email.text.id,
				emailAccountId: emailAccount.id,
				test,
			}

			const emailRecord = await prisma.email.upsert({
				where: {
					messageId: email.messageId,
				},
				create: data,
				update: data,
				select: {id: true},
			})

			return emailRecord
		} catch (error) {
			sendAppsignalError(error)
			throw new Error('Failed to save email to database', {cause: error})
		}
	},
})
