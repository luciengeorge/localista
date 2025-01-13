import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import { unified } from '~/utils/unified'
import { requireUser } from '~/utils/auth.server'
import { prisma } from '~/utils/db.server.ts'
import { redirectWithToast } from '~/utils/cookies/toast.server.ts'

function getOauthRedirectUrl(provider: string, userId: string) {
	return unified.auth.getUnifiedIntegrationAuth({
		integrationType:provider || '',
		workspaceId: '678196f4770ba4d9eb7a1f2e',
		successRedirect: `${process.env.DOMAIN}/api/oauth/${provider}`,
		failureRedirect: `${process.env.DOMAIN}/settings/integrations`,
		externalXref: userId,
		env: process.env.NODE_ENV === 'development' ? 'Lucien' : 'Production',
		state: Buffer.from(JSON.stringify({
			user_id: userId,
			timestamp: Date.now(),
		})).toString('base64')
	})	
}

export async function loader({ request, params }: LoaderFunctionArgs) {
	try {
		const { user } = await requireUser(request)
		const url = new URL(request.url);
		console.log(await unified.connection.listUnifiedConnections({ env: process.env.NODE_ENV === 'development' ? 'Lucien' : 'Production', externalXref: user.id }));

		if (url.searchParams.has('id') && url.searchParams.has('state')) {
			const data = await unified.connection.listUnifiedConnections({ env: process.env.NODE_ENV === 'development' ? 'Lucien' : 'Production', externalXref: user.id });
			const newConnection = data.find(connection => connection.id === url.searchParams.get('id') && connection.externalXref === user.id && connection.integrationType === params.provider)
			const prismaData = {
				providerName: params.provider || '',
				providerId: newConnection?.id || url.searchParams.get('id'),
				accessToken: newConnection?.auth?.accessToken,
				refreshToken: newConnection?.auth?.refreshToken,
				createdAt: newConnection?.createdAt,
				updatedAt: newConnection?.updatedAt,
				expiresAt: newConnection?.auth?.expiryDate,
				userId: user.id,
			};

			await prisma.connection.upsert({
				where: { providerId: newConnection?.id || '' },
				create: prismaData,
				update: prismaData,
			});

			return await redirectWithToast('/settings/integrations', {
				status: 'success',
				title: 'Success',
				description: `Successfully authenticated with ${params.provider}`,
			})
		};

		return redirect('/settings/integrations');
	} catch (error) {
		return await redirectWithToast('/settings/integrations', {
			status: 'error',
			title: 'Error',
			description: 'Oupss something went wrong, please try again or contact us'
		});
	}
}

export async function action({ request, params }: ActionFunctionArgs) {
	const { user } = await requireUser(request)
	
	switch(request.method) {
		case 'POST':
			return redirect(await getOauthRedirectUrl(params.provider, user.id));
		case 'DELETE':
			break;
		default:
			return redirect('/settings/integrations');
	}
}
