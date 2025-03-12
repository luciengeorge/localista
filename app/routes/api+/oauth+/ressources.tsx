import { invariantResponse } from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	data,
} from '@remix-run/node'
import { requireUser } from '~/utils/auth.server'
import { redirectWithToast } from '~/utils/cookies/toast.server'
import { prisma } from '~/utils/db.server'
import { validatePostRequest } from '~/utils/forms.server'
import { oauthConnectionState } from '~/utils/oauth_connection.server'
import { unified } from '~/utils/unified.server'

export async function action({ request }: ActionFunctionArgs) {
	try {
		const { client, user } = await requireUser(request)
		const formData = await validatePostRequest(request)
		const url = new URL(request.headers.get('referer'))

		invariantResponse(formData.get('payload'), 'Must defined payload')
		invariantResponse(formData.get('schema'), 'Must define schema')
		invariantResponse(formData.get('schema') === 'contact', 'Schema must be contact value')

		const connectionState = oauthConnectionState ? await oauthConnectionState(client.id) : undefined

		if (!connectionState || connectionState.status === 'error')
			return data({ message: 'Unauthorized', status: 'error' } as const, { status: 401 })


		await Promise.all(
			JSON.parse(formData.get('payload')).map(async guestId => {
				const guest = await prisma.guest.findUniqueOrThrow({
					where: {
						id: guestId
					},
					select: {
						contact: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								phone: true,
								companyName: true,
								email: true,
								crmId: true,
							},
						},
					},
				})
				const payload = {
					name: `${guest.contact.firstName} ${guest.contact.lastName}`,
					...(user[`${connectionState.connection.providerName.toUpperCase()}UserId`] && {user_id: user[`${connectionState.connection.providerName.toUpperCase()}UserId`]}),
					...(guest.contact.companyName && {company: guest.contact.companyName}),
					...(guest.contact.email && {emails: [{email: guest.contact.email, type: 'OTHER'}]}),
					...(guest.contact.phone && {telephones: [{telephone: guest.contact.phone, type: 'OTHER'}]}),
				}

				if (!guest?.contact.crmId) {
					const newCrmContact = await unified.crm.createCrmContact({connectionId: connectionState.connection.providerId, crmContact: payload})				
					await prisma.contact.update({
						where: {
							id: guest.contact.id,
						},
						data: {
							crmId: newCrmContact.id,
							crmModule: formData.get('schema')
						},
					})
					return;
				}

				const unifiedContact = await unified.crm.getCrmContact({connectionId: connectionState.connection.providerId, id: guest.contact.crmId})

				if (unifiedContact) {
					const emailIndex = unifiedContact.emails?.findIndex(
						item => item.email?.toLowerCase() === guest.contact.email.trim().toLowerCase(),
					)
				}
			}))

		return redirectWithToast(url.pathname, {
			status: 'success',
			description: 'Data pushed to your CRM',
		})
	} catch (error: Error | Response | unknown) {
		if (error instanceof Response) {
			return data(
				{ status: 'error', message: error.statusText },
				{ status: error.status }
			)
		}

		return data({ status: 'error', message: error instanceof Error ? error.message : '' } as const, { status: 500 })
	}
}
