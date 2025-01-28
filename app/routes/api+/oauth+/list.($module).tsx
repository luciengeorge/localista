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
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {unified} from '~/utils/unified.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	try {
		const {user} = await requireUser(request)
		const connection = await prisma.connection.findFirstOrThrow({
			where: {
				userId: user.id,
				providerName: {in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME]},
			},
			select: {providerId: true, providerName: true},
		})
		const result: {
			status: 'success' | 'error'
			list?: Array<
				MarketingList | CrmEvent | MarketingMember | CrmLead | CrmDeal
			>
			message?: string
		} = {
			status: 'success',
		}
		const url = new URL(request.url)
		const queryParams = new Map()
		const unifiedQueryParamsCommun = {
			connectionId: connection.providerId,
		}

		for (const [key, value] of url.searchParams.entries()) {
			if (value.match(/^\d+$/)) {
				queryParams.set(key, parseInt(value))
				continue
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
			return data(result, {status: 400})
		}

		return result
	} catch (error: Error | PrismaClientKnownRequestError | unknown | SDKError) {
		let message

		if (error instanceof SDKError) {
			message = JSON.parse(error.body)?.message
		}

		if (
			error instanceof Error ||
			error instanceof PrismaClientKnownRequestError
		) {
			message = error.message
		}

		return data(
			{
				status: 'error',
				message:
					process.env.NODE_ENV === 'development'
						? message
						: 'Oups.. Something wrong, please try again or contact us',
			},
			{
				status: 500,
			},
		)
	}
}
