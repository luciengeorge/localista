import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, data} from '@remix-run/node'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import type {CrmContact} from '@unified-api/typescript-sdk/sdk/models/shared'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import {unified} from '~/utils/providers/unified.server'

export async function action({request}: ActionFunctionArgs) {
	let url

	try {
		const {client, user} = await requireUser(request)
		const formData = await validatePostRequest(request)
		url = new URL(request.headers.get('referer') as string)

		invariantResponse(formData.get('payload'), 'Must defined payload')
		invariantResponse(
			Array.isArray(JSON.parse(formData.get('payload') as string)),
			'Payload must be an array',
		)
		invariantResponse(formData.get('schema'), 'Must define schema')
		invariantResponse(
			formData.get('schema') === 'contact',
			'Schema must be contact value',
		)

		const connectionState = await oauthConnectionState(client.id)

		if (connectionState.status === 'error')
			return data({message: 'Unauthorized', status: 'error'} as const, {
				status: 401,
			})

		await Promise.all(
			JSON.parse(formData.get('payload') as string).map(
				async (guestId: string) => {
					const guest = await prisma.guest.findUniqueOrThrow({
						where: {
							id: guestId,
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
						...(connectionState.connection.providerName.toLowerCase() ===
							HUBSPOT_PROVIDER_NAME && {user_id: user.hubspotUserId}),
						...(guest.contact.companyName && {
							company: guest.contact.companyName,
						}),
						...(guest.contact.email && {
							emails: [{email: guest.contact.email, type: 'OTHER'}],
						}),
						...(guest.contact.phone && {
							telephones: [{telephone: guest.contact.phone, type: 'OTHER'}],
						}),
					} as CrmContact

					if (!guest?.contact.crmId) {
						if (
							connectionState.connection.providerName === HUBSPOT_PROVIDER_NAME
						) {
							const result = await unified.passthrough.createPassthroughJson({
								connectionId: connectionState.connection.providerId,
								path: '/crm/v3/objects/contacts',
								requestBody: {
									properties: {
										email: guest.contact.email.trim().toLowerCase(),
										firstname: guest.contact.firstName,
										lastname: guest.contact.lastName,
										hubspot_owner_id: user.hubspotUserId,
										...(guest.contact.phone && {phone: guest.contact.phone}),
										...(guest.contact.companyName && {
											company: guest.contact.companyName,
										}),
									},
								},
							})

							await prisma.contact.update({
								where: {
									id: guest.contact.id,
								},
								data: {
									crmId: result?.result.id,
									crmModule: formData.get('schema') as string,
								},
							})
							return
						}

						const newCrmContact = await unified.crm.createCrmContact({
							connectionId: connectionState.connection.providerId,
							crmContact: payload,
						})
						await prisma.contact.update({
							where: {
								id: guest.contact.id,
							},
							data: {
								crmId: newCrmContact.id,
								crmModule: formData.get('schema') as string,
							},
						})
						return
					}

					const unifiedContact = await unified.crm.getCrmContact({
						connectionId: connectionState.connection.providerId,
						id: guest.contact.crmId,
					})

					if (unifiedContact) {
						const mail = guest.contact.email.trim().toLowerCase()
						const contactPhone = guest.contact.phone?.trim().toLowerCase()

						const emailIndex = unifiedContact.emails?.findIndex(
							item => item.email?.toLowerCase() === mail,
						)
						const phoneIndex = unifiedContact.telephones?.findIndex(
							phone => phone.telephone.toLowerCase() === contactPhone,
						)

						if (
							connectionState.connection.providerName === HUBSPOT_PROVIDER_NAME
						) {
							await unified.passthrough.patchPassthroughJson({
								connectionId: connectionState.connection.providerId,
								path: `crm/v3/objects/contacts/${unifiedContact.id}`,
								requestBody: {
									properties: {
										email: guest.contact.email.trim().toLowerCase(),
										firstname: guest.contact.firstName,
										lastname: guest.contact.lastName,
										hubspot_owner_id: user.hubspotUserId,
										...(guest.contact.phone && {phone: guest.contact.phone}),
										...(guest.contact.companyName && {
											company: guest.contact.companyName,
										}),
									},
								},
							})

							return
						}

						await unified.crm.updateCrmContact({
							connectionId: connectionState.connection.providerId,
							id: unifiedContact.id || '',
							crmContact: {
								...payload,
								emails:
									unifiedContact.emails === undefined
										? [{email: mail, type: 'OTHER'}]
										: emailIndex === -1
											? [{email: mail, type: 'OTHER'}]
											: unifiedContact.emails,
								...(contactPhone === undefined
									? {}
									: unifiedContact.telephones === undefined
										? {telephones: [{telephone: contactPhone, type: 'OTHER'}]}
										: phoneIndex === -1
											? {telephones: [{telephone: contactPhone, type: 'OTHER'}]}
											: unifiedContact.telephones),
							},
						})
					}
				},
			),
		)

		return redirectWithToast(url.pathname, {
			status: 'success',
			description: 'Data pushed to your CRM',
		})
	} catch (error: Error | Response | SDKError | unknown) {
		const toastParams: {status: 'error'; description: string; code?: number} = {
			status: 'error',
			description: '',
		}

		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			unifiedErrorObject.statusCode >= 500 && sendAppsignalError(error)

			toastParams.description = unifiedErrorObject.message
			toastParams.code = unifiedErrorObject.statusCode
		}

		if (error instanceof Response) {
			toastParams.description = error.statusText
			toastParams.code = error.status
		}

		if (error instanceof Error) {
			sendAppsignalError(error)

			toastParams.description = error.message
			toastParams.code = 500
		}

		return redirectWithToast(
			(url as URL).pathname,
			{
				status: toastParams.status,
				description: toastParams.description,
			},
			{
				status: toastParams.code,
			},
		)
	}
}
