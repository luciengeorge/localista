import {add} from 'date-fns'
import {type z} from 'zod'
import {
	INSTAGRAM_PROVIDER_NAME,
	type ProviderNameSchema,
} from '~/components/provider-connection-form'
import {authenticator, type CurrentUser} from '../auth/auth.server'
import {
	connectionSessionStorage,
	type providers,
} from '../cookies/connections.server'
import {
	destroyRedirectToHeader,
	getRedirectCookieValue,
} from '../cookies/redirect-cookie.server'
import {redirectWithToast} from '../cookies/toast.server'
import {prisma} from '../data/db.server'
import {combineHeaders} from '../web-http/web'
import {getInstagramProfile} from './callbacks/instagram.server'

export async function handleConnectionsCallback({
	request,
	providerName,
	label,
	user,
	clientId,
}: {
	request: Request
	providerName: Exclude<
		z.infer<typeof ProviderNameSchema>,
		'email' | 'customerio' | 'salesforce' | 'hubspot' | 'stripe'
	>
	label: string
	user: CurrentUser
	clientId: string
}) {
	const profile = await getProviderProfile(request, providerName, label)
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

	await prisma.connection
		.create({
			data: {
				providerName,
				clientId,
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
		case INSTAGRAM_PROVIDER_NAME:
			// void postInstagramAuthenticationTask.trigger({
			// 	connection,
			// })
			connectionSession.set(
				authenticator.sessionStrategyKey,
				INSTAGRAM_PROVIDER_NAME,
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
		default:
			throw await redirectWithToast('/settings', {
				title: 'Connection Failed',
				status: 'error',
				description: `There was an error connecting your ${label} account`,
			})
	}
}

export async function getProviderProfile(
	request: Request,
	providerName: keyof typeof providers,
	label: string,
) {
	const redirectTo = getRedirectCookieValue(request)

	switch (providerName) {
		case INSTAGRAM_PROVIDER_NAME: {
			return getInstagramProfile(request)
		}
		default: {
			return authenticator
				.authenticate(providerName, request, {throwOnError: true})
				.catch(async () => {
					const redirectToParam = redirectTo
						? new URLSearchParams({redirectTo}).toString()
						: ''
					throw await redirectWithToast(
						['/settings', redirectToParam].filter(Boolean).join('?'),
						{
							status: 'error',
							title: 'Auth Failed',
							description: `There was an error authenticating with ${label}`,
						},
						{
							headers: {
								'set-cookie': destroyRedirectToHeader,
							},
						},
					)
				})
		}
	}
}
