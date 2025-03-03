import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {unified} from '~/utils/unified.server'

export async function loader({request}: LoaderFunctionArgs) {
	try {
		const {client} = await requireUser(request)
		const connection = await prisma.connection.findFirst({
			where: {
				clientId: client.id,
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
				return data(
					{
						code: unifiedErrorObject.statusCode,
						message: unifiedErrorObject.message,
						status: 'error',
					} as const,
					{status: unifiedErrorObject.statusCode},
				)
			}

			unifiedErrorObject.statusCode >= 500 && sendAppsignalError(error)
			return data(
				{
					code: unifiedErrorObject.statusCode,
					message: unifiedErrorObject.message,
					status: 'error',
				} as const,
				{status: 500},
			)
		}

		sendAppsignalError(error)
		return data(
			{
				status: 'error',
				code: 500,
				message:
					process.env.NODE_ENV === 'development' &&
					(error instanceof Error ||
						error instanceof PrismaClientKnownRequestError)
						? error.message
						: 'Something went wrong while fetching data from your CRM. Please try again or contact us',
			} as const,
			{
				status: 500,
			},
		)
	}
}
