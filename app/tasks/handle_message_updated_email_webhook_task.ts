import {type MessageUpdatedWebhookSchema} from '@/utils/communication/email-engine/schemas'
import {task} from '@trigger.dev/sdk/v3'
import {type z} from 'zod'

export const handleMessageUpdatedEmailWebhookTask = task({
	id: 'handle-updated-message-email-webhook',
	run: async ({
		data: _data,
	}: {
		data: z.infer<typeof MessageUpdatedWebhookSchema>
	}) => {
		// no-op
		// const flags = data.data.changes.flags
		// const emailAccount = await prisma.emailAccount.findUnique({
		// 	where: {
		// 		accountId: data.account,
		// 	},
		// 	select: {
		// 		id: true,
		// 	},
		// })
		// if (!emailAccount) {
		// 	throw new Error('Email account not found')
		// }
		// const existingEmail = await prisma.email.findUnique({
		// 	where: {
		// 		emailAccountId_emailEngineId: {
		// 			emailEngineId: data.data.id,
		// 			emailAccountId: emailAccount.id,
		// 		},
		// 	},
		// 	select: {id: true},
		// })
		// if (flags && flags.value.includes('\\Seen') && existingEmail?.id) {
		// 	await prisma.email
		// 		.update({
		// 			where: {
		// 				id: existingEmail.id,
		// 			},
		// 			data: {
		// 				seen: true,
		// 			},
		// 		})
		// 		.catch(() => {}) // no-op if the email is not found
		// }
	},
})
