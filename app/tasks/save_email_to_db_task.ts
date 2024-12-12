import {task} from '@trigger.dev/sdk/v3'
import {setAppsignalError} from '~/utils/appsignal.server'
import {prisma} from '~/utils/db.server'
import {fetchAccount, getEmailInfo} from '~/utils/email_engine.server'

export const saveEmailToDbTask = task({
	id: 'save-email-to-db',
	run: async ({
		messageId,
		accountId,
		userId,
		test = false,
		retries = 0,
	}: {
		messageId: string
		accountId: string
		userId: string
		test?: boolean
		retries?: number
	}) => {
		try {
			const response = await getEmailInfo({messageId, accountId})
			const email = response.messages[0]
			if (!email && retries <= 3) {
				await saveEmailToDbTask.triggerAndWait(
					{messageId, accountId, userId, test, retries: retries + 1},
					{delay: `${(retries + 1) * 5}s`},
				)
				return
			}
			if (!email) {
				return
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
			if (!emailAccount) return

			const emailRecord = await prisma.email.create({
				data: {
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
				},
				select: {id: true},
			})

			return emailRecord
		} catch (error) {
			setAppsignalError(error)
			if (retries <= 3) {
				await saveEmailToDbTask.triggerAndWait(
					{messageId, accountId, userId, test, retries: retries + 1},
					{delay: `${(retries + 1) * 5}s`},
				)
				return
			}
			throw new Error('Failed to save email to database', {cause: error})
		}
	},
})
