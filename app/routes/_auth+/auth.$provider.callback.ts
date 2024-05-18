import {type LoaderFunctionArgs} from '@remix-run/node'
import {
	ProviderNameSchema,
	providerLabels,
} from '~/components/provider_connection_form'
import {postSalesforceConnection} from '~/tasks/postSalesforceConnection'
import {authenticator, requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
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
	await requireUser(request)
	const client = await requireClient(request)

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
				['/settings', redirectToParam].filter(Boolean).join('?'),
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
			'/settings',
			{
				title: 'Already Connected',
				description:
					existingConnection.clientId === client.id
						? `Your ${label} account is already connected.`
						: `The ${label} account is already connected to another account.`,
			},
			{
				headers: destroyRedirectTo,
			},
		)
	}

	const connection = await prisma.connection.create({
		data: {
			providerName,
			providerId: profile.organization_id,
			clientId: client.id,
			accessToken: profile.accessToken,
			refreshToken: profile.refreshToken,
			instanceUrl: profile.instanceUrl,
			tokenType: profile.tokenType,
		},
		select: {id: true, accessToken: true},
	})

	switch (providerName) {
		case 'salesforce':
			const handle = await postSalesforceConnection
				.trigger({
					request,
					profile,
					accessToken: connection.accessToken,
					connectionId: connection.id,
					clientId: client.id,
				})
				.catch(async (error: Error) => {
					throw await redirectWithToast('/settings', {
						title: 'Something went wrong',
						description: error.message,
						status: 'error',
					})
				})
			console.log({handle})
			// await handleSalesforceCallback({
			// 	request,
			// 	profile,
			// 	accessToken: connection.accessToken,
			// }).catch(async (error: Error) => {
			// 	await prisma.connection.delete({where: {id: connection.id}})
			// 	await prisma.customer.deleteMany({where: {clientId: client.id}})
			// 	await prisma.url.deleteMany({where: {clientId: client.id}})
			// 	throw await redirectWithToast('/settings', {
			// 		title: 'Something went wrong',
			// 		description: error.message,
			// 		status: 'error',
			// 	})
			// })
			break
		default:
			break
	}

	throw await redirectWithToast(
		'/settings',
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
