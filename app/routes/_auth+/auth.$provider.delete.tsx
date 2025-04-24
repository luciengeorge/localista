import {redirect} from 'react-router'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth/auth.server'
import {deleteAccount} from '~/utils/communication/email-engine/helpers.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import type {Route} from './+types/auth.$provider.delete'
export async function loader({request}: Route.LoaderArgs) {
	await requireUser(request)

	return redirect('/settings/integrations')
}

export async function action({request, params}: Route.ActionArgs) {
	const {user, client} = await requireUser(request)
	await validatePostRequest(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	switch (providerName) {
		case ProviderNameSchema.Values.email: {
			const emailAccount = await prisma.emailAccount.findUnique({
				where: {
					userId: user.id,
				},
				select: {
					id: true,
					accountId: true,
				},
			})
			if (emailAccount?.accountId) {
				await deleteAccount(emailAccount.accountId)
				await prisma.emailAccount
					.delete({
						where: {
							id: emailAccount.id,
						},
					})
					.catch(async () => {
						throw await redirectWithToast('/settings/integrations', {
							status: 'error',
							title: 'Error',
							description: `Error disconnecting from ${providerName}`,
						})
					})
				const defaultEmailAccount = await prisma.client.findUnique({
					where: {
						id: client.id,
					},
					select: {
						defaultEmailAccountId: true,
					},
				})
				if (!defaultEmailAccount?.defaultEmailAccountId) {
					const emailAccount = await prisma.emailAccount.findFirst({
						where: {
							user: {
								clientId: client.id,
							},
						},
					})
					if (emailAccount) {
						await prisma.client.update({
							where: {id: client.id},
							data: {
								defaultEmailAccountId: emailAccount.id,
							},
						})
					}
				}
			}
			break
		}
		case ProviderNameSchema.Values.customerio:
			await prisma.client
				.update({
					where: {id: client.id},
					data: {
						customerIoApiKey: null,
						customerIoSiteId: null,
						customerIoRegion: null,
						customerIoEnabled: false,
					},
				})
				.catch(async () => {
					throw await redirectWithToast('/settings/integrations', {
						status: 'error',
						title: 'Error',
						description: `Error disconnecting from ${providerName}`,
					})
				})
			break
		default:
			await prisma.connection
				.delete({
					where: {
						userId_providerName: {
							userId: user.id,
							providerName,
						},
					},
				})
				.catch(async () => {
					throw await redirectWithToast('/settings/integrations', {
						status: 'error',
						title: 'Error',
						description: `Error disconnecting from ${providerName}`,
					})
				})
	}

	return await redirectWithToast('/settings/integrations', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}`,
	})
}
