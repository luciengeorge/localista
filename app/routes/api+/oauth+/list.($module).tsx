import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {data, type LoaderFunctionArgs} from '@remix-run/node'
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
		const url = new URL(request.url)
		const queryParams = new Map()
		const unifiedQueryParamsCommun = {
			connectionId: connection.providerId,
		}

		if (!params.module) {
			return unified.list.listMartechLists(unifiedQueryParamsCommun)
		}

		for (const [key, value] of url.searchParams.entries()) {
			if (!isNaN(parseInt(value))) {
				queryParams.set(key, parseInt(value))
				continue
			}

			queryParams.set(key, value)
		}

		switch (params.module) {
			case 'list':
				return unified.list.listMartechLists({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'event':
				return unified.event.listCrmEvents({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'member':
				return unified.member.listMartechMembers({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'lead':
				return unified.lead.listCrmLeads({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'candidate':
				return unified.candidate.listAtsCandidates({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'contact':
				return unified.contact.listCrmContacts({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			case 'deal':
				return unified.deal.listCrmDeals({
					...unifiedQueryParamsCommun,
					...(queryParams.size && Object.fromEntries(queryParams.entries())),
				})
			default:
				return data(
					{
						error:
							'params value must be either list, contacts, event, leads, member',
					},
					{status: 400},
				)
		}
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		const serverError = 'Oups.. Something wrong, please try again or contact us'
		const message =
			error instanceof Error || error instanceof PrismaClientKnownRequestError
				? process.env.NODE_ENV === 'development'
					? error.message
					: serverError
				: serverError

		return data(
			{
				message:
					process.env.NODE_ENV === 'development'
						? error instanceof Error
							? error.message
							: message
						: message,
			},
			{
				status: 500,
			},
		)
	}
}
