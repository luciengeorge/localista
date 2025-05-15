import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '@/components/provider-connection-form'
import {prisma} from '@/utils/data/db.server'
import {unified} from '@/utils/providers/unified.server'
import {captureException} from '@sentry/react-router'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {PrismaClientKnownRequestError} from '~/prisma/client/runtime/library'

export const oauthConnectionState = async (clientId: string) => {
	let connection

	try {
		connection = await prisma.connection.findFirst({
			where: {
				clientId: clientId,
				providerName: {
					in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME],
				},
			},
		})

		if (!connection)
			return {status: 'error', code: 401, message: 'Unauthorized'} as const

		await unified.connection.getUnifiedConnection({id: connection.providerId})

		return {connection, status: 'success'} as const
	} catch (error) {
		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			if (
				unifiedErrorObject.statusCode === 404 ||
				unifiedErrorObject.statusCode === 401
			) {
				await prisma.connection.delete({where: {id: connection?.id}})
				return {
					code: unifiedErrorObject.statusCode,
					message: unifiedErrorObject.message,
					status: 'error',
				} as const
			}

			unifiedErrorObject.statusCode >= 500 && captureException(error)
			return {
				code: unifiedErrorObject.statusCode,
				message: unifiedErrorObject.message,
				status: 'error',
			} as const
		}

		captureException(error)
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
}
