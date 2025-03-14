import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import type {
	CrmDeal,
	CrmEvent,
	CrmLead,
	MarketingList,
	MarketingMember,
} from '@unified-api/typescript-sdk/sdk/models/shared'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {unified} from '~/utils/providers/unified.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	let connection

	try {
		const {client} = await requireUser(request)
		connection = await prisma.connection.findFirstOrThrow({
			where: {
				clientId: client.id,
				providerName: {in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME]},
			},
			select: {providerId: true, providerName: true, id: true},
		})
		const result: {
			status: 'success' | 'error'
			code: number
			list?:
				| MarketingList[]
				| CrmEvent[]
				| MarketingMember[]
				| CrmLead[]
				| CrmDeal[]
			message?: string
		} = {
			status: 'success',
			code: 200,
		}
		const url = new URL(request.url)
		const queryParams = new Map()
		const unifiedQueryParamsCommun = {
			connectionId: connection.providerId,
		}

		for (const [key, value] of url.searchParams.entries()) {
			if (value.match(/^\d+$/)) {
				if (key !== 'listId') {
					queryParams.set(key, parseInt(value))
					continue
				}
			}

			queryParams.set(key, value)
		}

		switch (params.module) {
			case undefined:
				result.list = await unified.list.listMartechLists({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			case 'event':
				result.list = await unified.event.listCrmEvents({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			case 'member':
				result.list = await unified.member.listMartechMembers({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			case 'lead':
				result.list = await unified.lead.listCrmLeads({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			case 'contact':
				result.list = await unified.contact.listCrmContacts({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			case 'deal':
				result.list = await unified.deal.listCrmDeals({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
				break
			default:
				result.status = 'error'
				result.message =
					'params value must be either event, deal, contact, lead, member'
				break
		}

		if (result.status === 'error') {
			return data({...result, code: 400} as const, {status: 400})
		}

		return result
	} catch (error: Error | PrismaClientKnownRequestError | unknown | SDKError) {
		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			if (
				unifiedErrorObject.statusCode === 404 ||
				unifiedErrorObject.statusCode === 401
			) {
				if (connection) {
					await prisma.connection.delete({
						where: {
							id: connection.id,
						},
					})
				}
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

		sendAppsignalError(error, request)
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
