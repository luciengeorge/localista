import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {add} from 'date-fns'
import {
	ProviderNameSchema,
	providerLabels,
} from '~/components/provider_connection_form.tsx'
import postInstagramAuthenticationQueue from '~/queues/post_instagram_authentication_queue'
import {authenticator, requireUser} from '~/utils/auth.server.ts'
import {connectionSessionStorage} from '~/utils/connections.server'
import {prisma} from '~/utils/db.server'
import {combineHeaders} from '~/utils/misc'
import {handleCallbacks} from '~/utils/providers/callbacks.server'
import {destroyRedirectToHeader} from '~/utils/redirect-cookie.server.ts'
import {GoogleStrategyDefaultName} from '~/utils/strategies/google.server'
import {InstagramStrategyName} from '~/utils/strategies/instagram.server'
import {redirectWithToast} from '~/utils/toast.server.ts'

export const loader = defineLoader(async ({request, params}) => {
	const {user} = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const label = providerLabels[providerName]
	const profile = await handleCallbacks(request, providerName, label)
	const existingConnection = await prisma.connection.findUnique({
		select: {userId: true},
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
					existingConnection.userId === user.id
						? `Your ${label} account is already connected`
						: `The ${label} account is already connected to another account`,
			},
			{
				headers: {
					'set-cookie': destroyRedirectToHeader,
				},
			},
		)
	}

	const connection = await prisma.connection
		.create({
			data: {
				providerName,
				providerId: profile.id,
				userId: user.id,
				accessToken: profile.accessToken,
				refreshToken: profile.refreshToken,
				tokenType: profile.tokenType,
				expiresAt: add(new Date(), {seconds: profile.expiresIn}),
			},
			select: {
				id: true,
				providerId: true,
				accessToken: true,
				user: {
					select: {
						id: true,
						clientId: true,
					},
				},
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
					headers: {
						'set-cookie': destroyRedirectToHeader,
					},
				},
			)
		})

	const connectionSession = await connectionSessionStorage.getSession(
		request.headers.get('cookie'),
	)
	connectionSession.set(authenticator.sessionKey, profile)

	switch (providerName) {
		case InstagramStrategyName:
			void postInstagramAuthenticationQueue.enqueue({
				connection,
			})
			connectionSession.set(
				authenticator.sessionStrategyKey,
				InstagramStrategyName,
			)
			return await redirectWithToast(
				'/settings',
				{
					title: `Your ${label} account has been connected`,
					status: 'success',
					description: 'We are now syncing your data',
				},
				{
					headers: combineHeaders(
						{
							'set-cookie': destroyRedirectToHeader,
						},
						{
							'set-cookie':
								await connectionSessionStorage.commitSession(connectionSession),
						},
					),
				},
			)
		case GoogleStrategyDefaultName:
			return await redirectWithToast(
				'/settings',
				{
					title: `Your ${label} account has been connected`,
					status: 'success',
					description: 'We are now syncing your data',
				},
				{
					headers: {
						'set-cookie': destroyRedirectToHeader,
					},
				},
			)
		default:
			throw new Error(`Provider ${providerName} not supported`)
	}
})
