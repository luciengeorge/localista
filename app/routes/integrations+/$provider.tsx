import {type ActionFunctionArgs} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {deleteAccount, fetchAccount} from '~/utils/email_engine.server'
import {validatePostRequest} from '~/utils/forms.server'
import {redirectWithToast} from '~/utils/toast.server.ts'

import {type EmailAccountType} from '@prisma/client'
import {unstable_defineLoader as defineLoader} from '@remix-run/node'

export const loader = defineLoader(async ({request}) => {
	const {user} = await requireUser(request)
	const url = new URL(request.url)
	const params = url.searchParams
	const accountId = params.get('account')
	const account = accountId ? await fetchAccount(accountId) : null
	if (account) {
		const data = {
			providerName: 'email',
			providerId: account.oauth2.provider,
			userId: user.id,
			accessToken: account.oauth2.accessToken,
			refreshToken: account.oauth2.refreshToken,
			expiresAt: new Date(account.oauth2.expires),
			tokenType: account.oauth2.tokenType,
			emailAccount: {
				connectOrCreate: {
					create: {
						accountId: account.account,
						email: account.email,
						type: account.type as EmailAccountType,
					},
					where: {
						accountId: account.account,
					},
				},
			},
		}
		await prisma.connection
			.upsert({
				where: {
					providerName_providerId: {
						providerName: 'email',
						providerId: account.oauth2.provider,
					},
				},
				create: data,
				update: data,
			})
			.catch(async () => {
				throw await redirectWithToast('/settings', {
					status: 'error',
					title: 'Email account connection failed',
					description: 'Please try again',
				})
			})
		return await redirectWithToast('/settings', {
			status: 'success',
			title: 'Email account connected',
			description: 'You can now use this account to send emails',
		})
	}
	return await redirectWithToast('/settings', {
		status: 'error',
		title: 'Email account connection failed',
		description: 'Please try again',
	})
})

export async function action({request, params}: ActionFunctionArgs) {
	const {user} = await requireUser(request)
	await validatePostRequest(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	if (providerName === 'email') {
		const connection = await prisma.connection.findUnique({
			where: {
				userId_providerName: {
					userId: user.id,
					providerName,
				},
			},
			select: {
				emailAccount: {
					select: {
						accountId: true,
					},
				},
			},
		})
		if (connection?.emailAccount) {
			await deleteAccount(connection.emailAccount.accountId)
		}
	}
	await prisma.connection
		.delete({
			where: {
				userId_providerName: {
					providerName,
					userId: user.id,
				},
			},
		})
		.catch(async error => {
			console.error(error)
			throw await redirectWithToast('/settings', {
				status: 'error',
				title: 'Error',
				description: `Error disconnecting from ${providerName}`,
			})
		})

	return await redirectWithToast('/settings', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}`,
	})
}
