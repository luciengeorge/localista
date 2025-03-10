import {invariantResponse} from '@epic-web/invariant'
import {type Prisma} from '@prisma/client'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type Session,
} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {type Connection} from '@unified-api/typescript-sdk/sdk/models/shared'
import {capitalCase} from 'change-case'
import {
	HUBSPOT_PROVIDER_NAME,
	ProviderNameSchema,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {connectionSessionStorage} from '~/utils/cookies/connections.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {recoverMeetingLinks} from '~/utils/hubspot/helpers.server'
import {HubspotExtraAuthSchema} from '~/utils/hubspot/schemas'
import {unified} from '~/utils/providers/unified.server'

async function redirectWithErrorToast(
	error: Error | PrismaClientKnownRequestError | SDKError,
	connectionStorage: Session,
) {
	return await redirectWithToast(
		'/settings/integrations',
		{
			status: 'error',
			title: 'Error',
			description:
				process.env.NODE_ENV === 'development'
					? error.message
					: 'Something went wrong while authenticating. Please try again or contact us',
		},
		{
			headers: {
				'Set-Cookie':
					await connectionSessionStorage.destroySession(connectionStorage),
			},
		},
	)
}

export async function loader({request, params}: LoaderFunctionArgs) {
	let newUnifiedConnection: Connection | null = null
	const connectionStorage = await connectionSessionStorage.getSession(
		request.headers.get('Cookie'),
	)

	try {
		const {user, client} = await requireUser(request)

		const providerName = ProviderNameSchema.safeParse(params.provider)
		invariantResponse(providerName.success, 'Invalid provider name', {
			status: 400,
		})

		const url = new URL(request.url)
		const connectionId = url.searchParams.get('id')
		const state = url.searchParams.get('state')
		invariantResponse(state, 'bad request', {status: 400})
		const decodedState = JSON.parse(Buffer.from(state, 'base64').toString())
		const user_id = connectionStorage.get('user_id')
		const timestamp = connectionStorage.get('timestamp')
		const signature = connectionStorage.get('signature')
		invariantResponse(
			user_id === decodedState.user_id &&
				timestamp === decodedState.timestamp &&
				signature === decodedState.signature,
			'Bad request, try again',
			{status: 400},
		)

		if (connectionId && state) {
			const data = await unified.connection.getUnifiedConnection({
				id: connectionId,
			})
			newUnifiedConnection =
				data.integrationType === providerName.data &&
				data.externalXref === user.id
					? data
					: null

			invariantResponse(
				newUnifiedConnection?.id && newUnifiedConnection.auth?.accessToken,
				'No connection found',
				{status: 400},
			)
			const prismaData = {
				providerName: providerName.data,
				providerId: newUnifiedConnection.id,
				accessToken: newUnifiedConnection.auth.accessToken,
				refreshToken: newUnifiedConnection.auth.refreshToken,
				createdAt: newUnifiedConnection.createdAt,
				updatedAt: newUnifiedConnection.updatedAt,
				expiresAt: newUnifiedConnection.auth.expiryDate,
				userId: user.id,
				clientId: client.id,
				tokenType: 'unified_id',
				extra:
					newUnifiedConnection?.integrationType === HUBSPOT_PROVIDER_NAME
						? {
								portalId: newUnifiedConnection.auth.meta?.portalId,
							}
						: newUnifiedConnection?.integrationType === SALESFORCE_PROVIDER_NAME
							? {
									apiUrl: newUnifiedConnection.auth.apiUrl,
								}
							: {},
			} satisfies
				| Prisma.ConnectionUpsertArgs['create']
				| Prisma.ConnectionUpsertArgs['update']

			const connection = await prisma.connection.upsert({
				where: {
					providerName_providerId: {
						providerName: providerName.data,
						providerId: newUnifiedConnection.id,
					},
				},
				create: prismaData,
				update: prismaData,
				select: {
					id: true,
				},
			})

			if (providerName.data === HUBSPOT_PROVIDER_NAME) {
				const connectionExtra = HubspotExtraAuthSchema.safeParse(
					newUnifiedConnection.auth.meta,
				)
				if (connectionExtra.success) {
					await recoverMeetingLinks({
						organizationId: connectionExtra.data.portalId.toString(),
						connectionId: connection.id,
					})
				}
			}

			return await redirectWithToast(
				'/settings/integrations?oauth_status=signin',
				{
					status: 'success',
					title: 'Connected',
					description: `Successfully connected your ${params.provider} account`,
				},
				{
					headers: {
						'Set-Cookie':
							await connectionSessionStorage.destroySession(connectionStorage),
					},
				},
			)
		}
		return redirect('/settings/integrations', {
			headers: {
				'Set-Cookie':
					await connectionSessionStorage.destroySession(connectionStorage),
			},
		})
	} catch (error: Error | PrismaClientKnownRequestError | SDKError | unknown) {
		if (newUnifiedConnection?.id) {
			await unified.connection.removeUnifiedConnection({
				id: newUnifiedConnection.id,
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
			return redirectWithErrorToast(error, connectionStorage)
		}

		return await redirectWithToast(
			'/settings/integrations',
			{
				status: 'error',
				title: 'Error',
				description:
					'Something went wrong while authenticating. Please try again or contact us',
			},
			{
				headers: {
					'Set-Cookie':
						await connectionSessionStorage.destroySession(connectionStorage),
				},
			},
		)
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const connectionStorage = await connectionSessionStorage.getSession(
		request.headers.get('Cookie'),
	)

	try {
		invariantResponse(params.provider, 'Provider should be defined')
		const providerName = ProviderNameSchema.safeParse(params.provider)
		invariantResponse(providerName.success, 'Invalid provider name', {
			status: 400,
		})

		const {user, client} = await requireUser(request)
		const formData = await validatePostRequest(request)
		const intent = formData.get('intent')

		invariantResponse(intent === 'delete' || intent === 'post', 'Bad request', {
			status: 400,
		})

		switch (intent) {
			case 'post':
				const state = {
					user_id: user.id,
					timestamp: Date.now(),
					signature: process.env.OAUTH_SIGNATURE,
				}
				connectionStorage.set('user_id', state.user_id)
				connectionStorage.set('timestamp', state.timestamp)
				connectionStorage.set('signature', state.signature)
				const url = new URL(
					`https://api.unified.to/unified/integration/auth/${process.env.UNIFIED_WORKSPACE_ID}/${providerName.data}`,
				)
				url.searchParams.set(
					'success_redirect',
					`${process.env.DOMAIN}/api/oauth/${params.provider}`,
				)
				url.searchParams.set(
					'failure_redirect',
					`${process.env.DOMAIN}/settings/integrations`,
				)
				url.searchParams.set('external_xref', user.id)
				url.searchParams.set(
					'env',
					capitalCase(
						process.env.NODE_ENV === 'development' ? 'sandbox' : 'production',
					),
				)
				url.searchParams.set(
					'state',
					Buffer.from(JSON.stringify(state)).toString('base64'),
				)
				if (providerName.data === HUBSPOT_PROVIDER_NAME) {
					url.searchParams.set(
						'scopes',
						'oauth,webhook,crm.objects.owners.read,crm.objects.deals.read,crm.objects.contacts.read,crm.lists.read,crm.objects.companies.read,scheduler.meetings.meeting-link.read,crm.pipelines.orders.read,crm.schemas.custom.read,media_bridge.read,crm.lists.write,crm.objects.companies.write,crm.objects.contacts.write,crm.objects.deals.write,crm.pipelines.orders.write,settings.users.teams.read',
					)
				}
				const response = await fetch(url)
				const redirectUrl = await response.text()

				return redirect(redirectUrl, {
					headers: {
						'Set-Cookie':
							await connectionSessionStorage.commitSession(connectionStorage),
					},
				})
			case 'delete': {
				const idQueryParams = new URL(request.url).searchParams.get('id')
				invariantResponse(idQueryParams, 'Id query params should be defined')

				const connection = await prisma.connection.findFirstOrThrow({
					where: {
						AND: [{clientId: client.id}, {providerName: providerName.data}],
					},
				})

				if (connection.id !== idQueryParams) {
					return redirectWithErrorToast(
						new Error('Connection not found'),
						connectionStorage,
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
					description: `${capitalCase(providerName.data)} Account disconnected successfully`,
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

		sendAppsignalError(error, request)
		return redirectWithErrorToast(err, connectionStorage)
	}
}
