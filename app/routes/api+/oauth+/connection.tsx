import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {serverOnly$} from 'vite-env-only/macros'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {unified} from '~/utils/providers/unified.server'

export const oauthConnectionState = serverOnly$(async (clientId: string) => {
	try {
		const connection = await prisma.connection.findFirst({
			where: {
				clientId: clientId,
				providerName: {
					in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME],
				},
			},
		})

		if (!connection)
			return {status: 'error', code: 401, message: 'Unauthorized'}

		await unified.connection.getUnifiedConnection({id: connection.providerId})

		return {connection, status: 'success'} as const
	} catch (error) {
		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			if (
				unifiedErrorObject.statusCode === 404 ||
				unifiedErrorObject.statusCode === 401
			) {
				return {
					code: unifiedErrorObject.statusCode,
					message: unifiedErrorObject.message,
					status: 'error',
				} as const
			}

			unifiedErrorObject.statusCode >= 500 && sendAppsignalError(error)
			return {
				code: unifiedErrorObject.statusCode,
				message: unifiedErrorObject.message,
				status: 'error',
			} as const
		}

		sendAppsignalError(error)
		return {
			status: 'error',
			code: 500,
			message:
				process.env.NODE_ENV === 'development' &&
				(error instanceof Error ||
					error instanceof PrismaClientKnownRequestError)
					? error.message
					: 'Something went wrong while fetching data from your CRM. Please try again or contact us',
		} as const
	}
})

export async function loader({request}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const connectionState = oauthConnectionState
		? await oauthConnectionState(client.id)
		: {status: 'error', code: 500, message: 'Undefined'}

	if (connectionState.status === 'error') {
		return data(connectionState, {status: connectionState.code})
	}

	return connectionState
}
