import {invariantResponse} from '@epic-web/invariant'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server'
import {unified} from '~/utils/unified.server'

async function redirectWithErrorToast(
	error: Error | PrismaClientKnownRequestError | SDKError,
) {
	return await redirectWithToast('/settings/integrations', {
		status: 'error',
		title: 'Error',
		description:
			process.env.NODE_ENV === 'development'
				? error.message
				: 'Something went wrong while authenticating. Please try again or contact us',
	})
}

export async function loader({request, params}: LoaderFunctionArgs) {
	let newConnection

	try {
		const {user, client} = await requireUser(request)
		const url = new URL(request.url)

		if (url.searchParams.has('id') && url.searchParams.has('state')) {
			const data = await unified.connection.listUnifiedConnections({
				env: process.env.NODE_ENV === 'development' ? 'Production' : 'Production',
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
				providerId: newConnection?.id || '',
				accessToken: newConnection?.auth?.accessToken || '',
				refreshToken: newConnection?.auth?.refreshToken,
				createdAt: newConnection?.createdAt,
				updatedAt: newConnection?.updatedAt,
				expiresAt: newConnection?.auth?.expiryDate,
				userId: user.id,
				clientId: client.id,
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
	} catch (error: Error | PrismaClientKnownRequestError | SDKError | unknown) {
		if (newConnection) {
			await unified.connection.removeUnifiedConnection({
				id: newConnection.id || '',
			})
		}

		if (
			error instanceof Error ||
			error instanceof PrismaClientKnownRequestError ||
			error instanceof SDKError
		) {
			if (error instanceof SDKError) {
				error.message = JSON.parse(error.body)?.message
			}

			error.message =
				process.env.NODE_ENV === 'development'
					? error.message
					: 'Something went wrong while authenticating. Please try again or contact us'
			return redirectWithErrorToast(error)
		}
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	try {
		invariantResponse(params.provider, 'Provider should be defined')

		const {user, client} = await requireUser(request)
		const formData = await validatePostRequest(request)

		invariantResponse(
			formData.get('intent') === 'delete' || formData.get('intent') === 'post',
			'Intent must be either delete or post',
		)

		switch (formData.get('intent')) {
			case 'post':
				return redirect(
					await unified.auth.getUnifiedIntegrationAuth({
						integrationType: params.provider,
						workspaceId: process.env.UNIFIED_WORKSPACE_ID,
						successRedirect: `${process.env.DOMAIN}/api/oauth/${params.provider}`,
						failureRedirect: `${process.env.DOMAIN}/settings/integrations`,
						externalXref: user.id,
						env:
							process.env.NODE_ENV === 'development' ? 'Production' : 'Production',
						state: Buffer.from(
							JSON.stringify({
								user_id: user.id,
								timestamp: Date.now(),
							}),
						).toString('base64'),
						...(params.provider === HUBSPOT_PROVIDER_NAME && {
							scopes: [
								'crm_contact_read',
								'crm_contact_write',
								'crm_lead_read',
								'crm_lead_write',
								'crm_deal_read',
								'crm_deal_write',
								'crm_company_read',
								'crm_company_write',
								'martech_list_read',
								'martech_list_write',
								'martech_member_read',
								'martech_member_write',
								'metadata_metadata_read',
								'metadata_metadata_write',
							],
						}),
					}),
				)
			case 'delete': {
				const idQueryParams = new URL(request.url).searchParams.get('id')
				invariantResponse(idQueryParams, 'Id query params should be defined')

				const connection = await prisma.connection.findFirstOrThrow({
					where: {
						AND: [{clientId: client.id}, {providerName: params.provider}],
					},
				})

				if (connection.id !== idQueryParams) {
					return redirectWithErrorToast(
						new Error('cannot log out from this session'),
					)
				}

				await prisma.connection.delete({
					where: {
						id: connection.id,
					},
				})
				await unified.connection.removeUnifiedConnection({
					id: connection.providerId,
				})

				return await redirectWithToast('/settings/integrations', {
					title: 'Success',
					status: 'success',
					description: `Successfully log out from ${params.provider}`,
				})
			}
			default:
				return redirect('/settings/integrations')
		}
	} catch (error:
		| Error
		| PrismaClientKnownRequestError
		| SDKError
		| Response
		| any) {
		const message =
			'Something went wrong while authenticating. Please try again or contact us'
		let err: Error | PrismaClientKnownRequestError | SDKError | Response = error

		if (err instanceof Error || err instanceof PrismaClientKnownRequestError) {
			err.message =
				process.env.NODE_ENV === 'development' ? err.message : message
		}

		if (err instanceof SDKError) {
			if (err.body) {
				err.message =
					process.env.NODE_ENV === 'development'
						? JSON.parse(err.body)?.message
						: message
			}
		}

		if (err instanceof Response) {
			err = new Error(message)
		}

		sendAppsignalError(error)
		return redirectWithErrorToast(err)
	}
}
