import {parseWithZod} from '@conform-to/zod'
import type {CrmProvider} from '@prisma/client'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {SDKError} from '@unified-api/typescript-sdk/sdk/models/errors/sdkerror'
import type {CrmContact} from '@unified-api/typescript-sdk/sdk/models/shared'
import {data} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {z, ZodError} from 'zod'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast, type ToastInput} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {oauthConnectionState} from '~/utils/oauth_connection.server'
import {unified} from '~/utils/providers/unified.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import type {Route} from './+types/resources'

const FormSchema = z.object({
	payload: z.string().refine(value => {
		try {
			return Array.isArray(JSON.parse(value))
		} catch {
			return false
		}
	}, 'Invalid payload'),
	schema: z.literal('contact'),
})

export async function action({request}: Route.ActionArgs) {
	const referrer = getReferrerRoute(request)

	try {
		const {client, user} = await requireUser(request)
		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: FormSchema.transform(data => {
				return {
					payload: JSON.parse(data.payload),
					schema: data.schema,
				}
			}),
		})
		if (submission.status !== 'success') {
			return data({message: 'Invalid payload', status: 'error'} as const, {
				status: submission.status === 'error' ? 400 : 200,
			})
		}

		const connectionState = await oauthConnectionState(client.id)

		if (connectionState.status === 'error')
			return data({message: 'Unauthorized', status: 'error'} as const, {
				status: 401,
			})

		const fieldsMapped = await prisma.mappedCrmField.findMany({
			where: {
				clientId: client.id,
				provider:
					connectionState.connection.providerName.toUpperCase() as CrmProvider,
			},
		})

		const {payload, schema} = submission.value

		await Promise.all(
			payload.map(async (guestId: string) => {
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
								company: {
									select: {
										id: true,
										name: true,
									},
								},
								email: true,
								crmId: true,
								contactCustomFields: {
									select: {
										customField: true,
										data: true,
									},
								},
							},
						},
					},
				})
				const payload: CrmContact = {
					name: `${guest.contact.firstName} ${guest.contact.lastName}`,
					...(connectionState.connection.providerName.toLowerCase() ===
						HUBSPOT_PROVIDER_NAME && {user_id: user.hubspotUserId}),
					...(guest.contact.company?.name && {
						company: guest.contact.company.name,
					}),
					...(guest.contact.email && {
						emails: [{email: guest.contact.email, type: 'OTHER'}],
					}),
					...(guest.contact.phone && {
						telephones: [{telephone: guest.contact.phone, type: 'OTHER'}],
					}),
				}
				const customFields = fieldsMapped.reduce<{[key: string]: string}>(
					(accumulator, nextValue) => {
						const item = guest.contact.contactCustomFields.find(
							obj => obj.customField.name === nextValue.toValue,
						)

						if (item) {
							if (item.data) {
								const data = item.data as {value: string}
								accumulator[nextValue.fromValue.toLowerCase()] = data.value
							}
						}

						return accumulator
					},
					{},
				)
				let unifiedContact: CrmContact | undefined = undefined

				try {
					const result = await unified.crm.listCrmContacts({
						connectionId: connectionState.connection.providerId,
						query:
							guest.contact.email ??
							`${guest.contact.firstName} ${guest.contact.lastName}`,
					})
					unifiedContact = result.find(item => {
						if (item.emails?.length && guest.contact.email)
							return item.emails.find(
								email =>
									email.email?.trim().toLowerCase() ===
									guest.contact.email?.trim().toLowerCase(),
							)
						return (
							item.name?.trim().toLowerCase().replace(/\s+/g, '') ===
							guest.contact.firstName.trim().toLowerCase() +
								guest.contact.lastName.trim().toLowerCase()
						)
					})

					if (unifiedContact?.id) {
						if (!guest.contact.crmId) {
							await prisma.contact.update({
								where: {
									id: guest.contact.id,
								},
								data: {
									crmId: unifiedContact.id,
								},
							})

							guest.contact.crmId = unifiedContact.id
						}
					}
				} catch (error: PrismaClientKnownRequestError | unknown) {
					if (error instanceof PrismaClientKnownRequestError) {
						return redirectWithToast(referrer, {
							status: 'error',
							description:
								process.env.NODE_ENV === 'development'
									? error.message
									: 'Something went wrong, pleade tyr again or contact us',
						})
					}
				}

				if (!guest?.contact.crmId) {
					if (
						connectionState.connection.providerName === HUBSPOT_PROVIDER_NAME
					) {
						if (guest.contact.email) {
							z.string().email().parse(guest.contact.email)
						}

						const result = await unified.passthrough.createPassthroughJson({
							connectionId: connectionState.connection.providerId,
							path: '/crm/v3/objects/contacts',
							requestBody: {
								properties: {
									email: guest.contact.email?.trim().toLowerCase(),
									firstname: guest.contact.firstName,
									lastname: guest.contact.lastName,
									hubspot_owner_id: user.hubspotUserId,
									...(guest.contact.phone && {phone: guest.contact.phone}),
									...(guest.contact.company?.name && {
										company: guest.contact.company.name,
									}),
									...customFields,
								},
							},
						})

						await prisma.contact.update({
							where: {
								id: guest.contact.id,
							},
							data: {
								crmId: result?.result.id,
								crmModule: schema,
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
							crmModule: schema,
						},
					})
					return
				}

				if (unifiedContact && unifiedContact.id) {
					const mail = guest.contact.email?.trim().toLowerCase()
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
									email: guest.contact.email?.trim().toLowerCase(),
									firstname: guest.contact.firstName,
									lastname: guest.contact.lastName,
									hubspot_owner_id: user.hubspotUserId,
									...(guest.contact.phone && {phone: guest.contact.phone}),
									...(guest.contact.company?.name && {
										company: guest.contact.company.name,
									}),
									...customFields,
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
			}),
		)

		return redirectWithToast(safeRedirect(referrer), {
			status: 'success',
			description: 'The data has been pushed to your CRM',
		})
	} catch (error: Error | Response | SDKError | ZodError | unknown) {
		const toastParams: ToastInput & {code?: number} = {
			status: 'error',
			description: '',
		}

		if (error instanceof SDKError) {
			const unifiedErrorObject = JSON.parse(error.body)

			if (unifiedErrorObject.statusCode >= 500) {
				sendAppsignalError(error)

				toastParams.description =
					process.env.NODE_ENV === 'development'
						? unifiedErrorObject.message
						: 'Something went wrong. Please try again or contact us'
				toastParams.code = unifiedErrorObject.statusCode
			}

			if (
				unifiedErrorObject.statusCode === 400 &&
				unifiedErrorObject.error === 'Bad Request'
			) {
				toastParams.status = 'warning'
				toastParams.code = unifiedErrorObject.statusCode
				toastParams.description =
					'One or more fields contain values that do not match the required format. Please ensure that all fields match the format on your CRM and do not include any unnecessary whitespaces.'
			}
		}

		if (error instanceof Response) {
			toastParams.description = error.statusText
			toastParams.code = error.status
		}

		if (error instanceof Error) {
			if (!toastParams.code) {
				sendAppsignalError(error)

				toastParams.description = error.message
				toastParams.code = 500
			}
		}

		if (error instanceof ZodError) {
			toastParams.description = 'Email invalid'
			toastParams.code = 400
		}

		return redirectWithToast(
			safeRedirect(referrer),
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
