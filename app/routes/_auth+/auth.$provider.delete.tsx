import {
	type ActionFunctionArgs,
	unstable_defineLoader as defineLoader,
	redirect,
} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {deleteAccount} from '~/utils/email_engine.server'
import {validatePostRequest} from '~/utils/forms.server'
import {redirectWithToast} from '~/utils/toast.server.ts'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	return redirect('/settings')
})

export async function action({request, params}: ActionFunctionArgs) {
	const {user} = await requireUser(request)
	await validatePostRequest(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	if (params.provider === 'email') {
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
			const response = await deleteAccount(emailAccount.accountId)
			if (!response.deleted) {
				throw await redirectWithToast('/settings', {
					status: 'error',
					title: 'Error',
					description: `Error disconnecting from ${providerName}`,
				})
			}
			await prisma.emailAccount
				.delete({
					where: {
						id: emailAccount.id,
					},
				})
				.catch(async () => {
					throw await redirectWithToast('/settings', {
						status: 'error',
						title: 'Error',
						description: `Error disconnecting from ${providerName}`,
					})
				})
		}
	} else {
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
				throw await redirectWithToast('/settings', {
					status: 'error',
					title: 'Error',
					description: `Error disconnecting from ${providerName}`,
				})
			})
	}

	return await redirectWithToast('/settings', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}`,
	})
}
