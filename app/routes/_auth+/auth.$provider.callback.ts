import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {add} from 'date-fns'
import {
	ProviderNameSchema,
	providerLabels,
} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server'
import {handleCallbacks} from '~/utils/providers/callbacks.server'
import {destroyRedirectToHeader} from '~/utils/redirect-cookie.server.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

export const destroyRedirectTo = {
	'set-cookie': destroyRedirectToHeader,
}

export const loader = defineLoader(async ({request, params}) => {
	const {client} = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const label = providerLabels[providerName]
	const profile = await handleCallbacks(request, providerName, label)
	console.log(profile)

	const existingConnection = await prisma.connection.findUnique({
		select: {clientId: true},
		where: {
			providerName_providerId: {providerName, providerId: profile.id},
		},
	})

	if (existingConnection) {
		throw await redirectWithToast(
			'/settings',
			{
				title: 'Already Connected',
				description:
					existingConnection.clientId === client.id
						? `Your ${label} account is already connected`
						: `The ${label} account is already connected to another account`,
			},
			{
				headers: destroyRedirectTo,
			},
		)
	}

	await prisma.connection
		.create({
			data: {
				providerName,
				providerId: profile.id,
				clientId: client.id,
				accessToken: profile.accessToken,
				refreshToken: profile.refreshToken,
				tokenType: profile.tokenType,
				expiresAt: add(new Date(), {seconds: profile.expiresIn}),
			},
			select: {
				id: true,
			},
		})
		.catch(async () => {
			throw await redirectWithToast(
				'/settings',
				{
					title: 'Connection Failed',
					status: 'error',
					description: `There was an error connecting your ${label} account`,
				},
				{
					headers: destroyRedirectTo,
				},
			)
		})

	switch (providerName) {
		// case 'salesforce':
		// 	await postSalesforceConnectionTask.trigger({
		// 		profile,
		// 		clientId: client.id,
		// 		connection,
		// 	})
		// 	break
		case 'instagram':
			return await redirectWithToast(
				'/settings',
				{
					title: `Your ${label} account has been connected`,
					status: 'success',
					description: 'We are now syncing your data',
				},
				{
					headers: destroyRedirectTo,
				},
			)
		default:
			throw new Error(`Provider ${providerName} not supported`)
	}
})
