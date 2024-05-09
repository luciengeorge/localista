import {type Url} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {
	ProviderNameSchema,
	providerLabels,
} from '~/components/provider_connection_form'
import {authenticator, requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {
	destroyRedirectToHeader,
	getRedirectCookieValue,
} from '~/utils/redirect-cookie.server'
import {redirectWithToast} from '~/utils/toast.server'

const destroyRedirectTo = {
	'set-cookie': destroyRedirectToHeader,
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const user = await requireUser(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	const redirectTo = getRedirectCookieValue(request)
	const label = providerLabels[providerName]

	const profile = await authenticator
		.authenticate(providerName, request, {throwOnError: true})
		.catch(async error => {
			console.error('Error authenticating', error)
			console.error(error)
			const redirectToParam = redirectTo
				? new URLSearchParams({redirectTo}).toString()
				: ''
			throw await redirectWithToast(
				['/integrations', redirectToParam].filter(Boolean).join('?'),
				{
					status: 'error',
					title: 'Auth Failed',
					description: `There was an error authenticating with ${label}.`,
				},
				{
					headers: destroyRedirectTo,
				},
			)
		})

	const existingConnection = await prisma.connection.findUnique({
		select: {clientId: true},
		where: {
			providerName_providerId: {providerName, providerId: profile.id},
		},
	})

	if (existingConnection) {
		throw await redirectWithToast(
			'/integrations',
			{
				title: 'Already Connected',
				description:
					existingConnection.clientId === user.client.id
						? `Your ${label} account is already connected.`
						: `The ${label} account is already connected to another account.`,
			},
			{
				headers: destroyRedirectTo,
			},
		)
	}

	await prisma.connection.create({
		data: {
			providerName,
			providerId: profile.organization_id,
			clientId: user.client.id,
			accessToken: profile.accessToken,
			refreshToken: profile.refreshToken,
			idToken: profile.idToken,
			instanceUrl: profile.instanceUrl,
			tokenType: profile.tokenType,
		},
	})

	const data = Object.entries(profile.urls)
		.map(([name, value]) => {
			if (!name || !value) {
				return null
			}
			return {
				name,
				value,
				clientId: user.client.id,
			}
		})
		.filter(Boolean) as Pick<Url, 'name' | 'value' | 'clientId'>[]

	await prisma.url.createMany({
		data,
	})

	throw await redirectWithToast(
		'/integrations',
		{
			title: 'Connected',
			status: 'success',
			description: `Your ${label} account has been connected.`,
		},
		{
			headers: destroyRedirectTo,
		},
	)
}
