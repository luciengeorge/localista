import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {unified} from '~/utils/unified'

function getOauthRedirectUrl(provider: string, userId: string) {
	return unified.auth.getUnifiedIntegrationAuth({
		integrationType: provider || '',
		workspaceId: process.env.UNIFIED_WORKSPACE_ID,
		successRedirect: `${process.env.DOMAIN}/api/oauth/${provider}`,
		failureRedirect: `${process.env.DOMAIN}/settings/integrations`,
		externalXref: userId,
		env: process.env.NODE_ENV === 'development' ? 'Lucien' : 'Production',
		state: Buffer.from(
			JSON.stringify({
				user_id: userId,
				timestamp: Date.now(),
			}),
		).toString('base64'),
	})
}

async function deleteOauthConnection(
	provider: string,
	connectionId: string,
	userId: string,
) {
	if (!provider || !connectionId || !userId) {
		throw new TypeError('Missing parameters')
	}

	const connection = await prisma.connection.findUniqueOrThrow({
		where: {
			userId_providerName: {
				userId: userId,
				providerName: provider,
			},
		},
	})

	if (connection.id !== connectionId) {
		throw new TypeError('Cannot log out from this session')
	}

	await prisma.connection.delete({
		where: {
			id: connection.id,
		},
	})
	await unified.connection.removeUnifiedConnection({id: connection.providerId})
}

async function redirectWithErrorToast(
	error: Error | PrismaClientKnownRequestError,
) {
	return await redirectWithToast('/settings/integrations', {
		status: 'error',
		title: 'Error',
		description:
			process.env.NODE_ENV === 'development'
				? error.message
				: 'Oupss something went wrong, please try again or contact us',
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	let newConnection

	try {
		const {user} = await requireUser(request)
		const url = new URL(request.url)

		if (url.searchParams.has('id') && url.searchParams.has('state')) {
			const data = await unified.connection.listUnifiedConnections({
				env: process.env.NODE_ENV === 'development' ? 'Lucien' : 'Production',
				externalXref: user.id,
			})
			newConnection = data.find(
				connection =>
					connection.id === url.searchParams.get('id') &&
					connection.externalXref === user.id &&
					connection.integrationType === params.provider,
			)
			const prismaData = {
				providerName: params.provider || '',
				providerId: newConnection?.id || url.searchParams.get('id'),
				accessToken: newConnection?.auth?.accessToken,
				refreshToken: newConnection?.auth?.refreshToken,
				createdAt: newConnection?.createdAt,
				updatedAt: newConnection?.updatedAt,
				expiresAt: newConnection?.auth?.expiryDate,
				userId: user.id,
				tokenType: 'unified_id',
			}

			await prisma.connection.upsert({
				where: {providerId: newConnection?.id || ''},
				create: prismaData,
				update: prismaData,
			})

			return await redirectWithToast('/settings/integrations', {
				status: 'success',
				title: 'Success',
				description: `Successfully authenticated with ${params.provider}`,
			})
		}

		return redirect('/settings/integrations')
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		if (newConnection) {
			await unified.connection.removeUnifiedConnection({
				id: newConnection.id || '',
			})
		}

		if (
			error instanceof Error ||
			error instanceof PrismaClientKnownRequestError
		) {
			return redirectWithErrorToast(error)
		}
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {user} = await requireUser(request)

		switch (request.method) {
			case 'POST':
				return redirect(
					await getOauthRedirectUrl(params.provider || '', user.id),
				)
			case 'DELETE':
				await deleteOauthConnection(
					params.provider || '',
					new URL(request.url).searchParams.get('id') || '',
					user.id,
				)
				return await redirectWithToast('/settings/integrations', {
					title: 'Success',
					status: 'success',
					description: `Successfully log out from ${params.provider}`,
				})
			default:
				return redirect('/settings/integrations')
		}
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		if (
			error instanceof Error ||
			error instanceof PrismaClientKnownRequestError
		) {
			return redirectWithErrorToast(error)
		}
	}
}
