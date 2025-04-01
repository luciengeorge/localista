import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import {requireUser} from '~/utils/auth/auth.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import {unified} from '~/utils/providers/unified.server'

export async function loader({request}: LoaderFunctionArgs) {
	try {
		const {client} = await requireUser(request)
		const oauthState = await oauthConnectionState(client.id)

		if (oauthState.status === 'error') {
			return data(
				{status: 'error', code: 401, message: 'Unauthorized'} as const,
				{status: 401},
			)
		}

		const url = new URL(request.url)
		const queryParams = new Map()
		const unifiedQueryParamsCommun: {connectionId: string; limit?: number} = {
			connectionId: oauthState.connection?.providerId,
		}
		let fields: Array<Record<'label' | 'name', string>> = []
		let hasMore: boolean

		for (const [key, value] of url.searchParams.entries()) {
			if (value.match(/^\d+$/)) {
				queryParams.set(key, parseInt(value))
				continue
			}

			if (key === 'label') {
				continue
			}

			queryParams.set(key, value)
		}
		const payload = {
			...unifiedQueryParamsCommun,
			...(queryParams.size && Object.fromEntries(queryParams.entries())),
		}

		//const metadata = await unified.metadata.listMetadataMetadatas(payload)
		const hubspotResponse = await unified.passthrough.listPassthroughs({
			connectionId: oauthState.connection.providerId,
			path: `/crm/v3/properties/contact`,
		})

		if (url.searchParams.has('label')) {
			fields = fields.concat(
				hubspotResponse?.result.results.filter(
					(item: {label: string; name: string}) =>
						item.label
							.trim()
							.toLowerCase()
							.includes(url.searchParams.get('label') ?? ''),
				),
			)
			console.log(fields, url.searchParams.get('label'))
			hasMore = false
		} else {
			const limit = queryParams.get('limit') || unifiedQueryParamsCommun.limit
			const startAt = payload.offset ?? 0
			const endAt = payload.offset ? payload.offset + limit : limit
			hasMore = payload.offset
				? payload.offset + limit < hubspotResponse?.result.results.length
				: limit >= hubspotResponse?.result.results.length
					? false
					: true
			fields = fields.concat(
				hubspotResponse?.result.results.slice(startAt, endAt),
			)
		}

		return {
			status: 'success',
			fields,
			hasMore,
		} as const
	} catch (error: Error | PrismaClientKnownRequestError | unknown | SDKError) {
		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			return data(
				{
					code: unifiedErrorObject.statusCode,
					message: unifiedErrorObject.message,
					status: 'error',
				} as const,
				{status: 500},
			)
		}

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
