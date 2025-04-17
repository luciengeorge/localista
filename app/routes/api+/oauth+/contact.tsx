import {redirect, type ActionFunctionArgs} from '@remix-run/node'
import { select } from 'node_modules/ts-pattern/dist/patterns'
import {z} from 'zod'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {EmailSchema, NameSchema} from '~/utils/auth/auth-schemas'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server'

export const ContactZodSchema = z.array(
	z.object({
		email: EmailSchema,
		firstName: NameSchema,
		lastName: NameSchema,
		crmId: z.string(),
		crmProvider: z.enum([SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME]),
		crmModule: z.enum(['member', 'lead', 'contact']),
	}),
)
export type Contact = z.infer<typeof ContactZodSchema>

export async function action({request}: ActionFunctionArgs) {
	try {
		const {client, user} = await requireUser(request)
		const body = await request.json()
		ContactZodSchema.parse(body.crmData)

		await prisma.$transaction(async prisma => {
			await Promise.all(
				body.crmData.map(async (item: Contact[0]) => {
					const contact = await prisma.contact.findUnique({where: {crmId: item.crmId}, select: {ownerId: true}})

					if (contact) {
						const updatedContact = await prisma.contact.update({
							where: {
								crmId: item.crmId
							},
							data: {
									...item,
								clientId: client.id,
								ownerId: contact.ownerId ?? user.id,
								email: item.email?.toLowerCase().trim(),
								crmProvider: item.crmProvider.toUpperCase() as
									| 'SALESFORCE'
									| 'HUBSPOT',
							}
						})
						return prisma.guest.upsert({
							where: {
								eventId_contactId: {
									eventId: body.eventId,
									contactId: updatedContact.id,

								},
							},
							create: {
								eventId: body.eventId,
								contactId: updatedContact.id,
								reviewedById: user.id,
								reviewedAt: new Date(),
								reviewStatus: 'APPROVED',
							},
							update: {
								eventId: body.eventId,
								contactId: updatedContact.id,
								reviewedById: user.id,
								reviewedAt: new Date(),
								reviewStatus: 'APPROVED'
							}
						})
					}
					
					const contactOwnerIdField = await prisma.contact.findUnique({
						where: {
							clientId_email: {
								clientId: client.id,
								email: item.email?.toLowerCase().trim(),
							},
						},
						select: {
							ownerId: true,
						},
					})
					const newContact = await prisma.contact.upsert({
						where: {
							clientId_email: {
								clientId: client.id,
								email: item.email?.toLowerCase().trim(),
							},
						},
						create: {
							...item,
							clientId: client.id,
							email: item.email?.toLowerCase().trim(),
							ownerId: user.id,
							crmProvider: item.crmProvider.toUpperCase() as
								| 'SALESFORCE'
								| 'HUBSPOT',
							guests: {
								create: {
									eventId: body.eventId,
									reviewedById: user.id,
									reviewedAt: new Date(),
									reviewStatus: 'APPROVED'
								},
							},
						},
						update: {
							...item,
							clientId: client.id,
							ownerId: contactOwnerIdField?.ownerId ?? user.id,
							email: item.email.toLowerCase().trim(),
							crmProvider: item.crmProvider.toUpperCase() as
								| 'SALESFORCE'
								| 'HUBSPOT',
						},
					})

					return prisma.guest.upsert({
							where: {
								eventId_contactId: {
									eventId: body.eventId,
									contactId: newContact.id,
								},
							},
							create: {
								eventId: body.eventId,
								contactId: newContact.id,
								reviewedById: user.id,
								reviewedAt: new Date(),
								reviewStatus: 'APPROVED'
							},
							update: {
								eventId: body.eventId,
								contactId: newContact.id,
								reviewedById: user.id,
								reviewedAt: new Date(),
								reviewStatus: 'APPROVED'
							}
						})
				}),
			)
		})

		return redirect(`/events/${body.eventId}/guests`)
	} catch (error: Error | any) {
		sendAppsignalError(error)
		const redirectUrl = new URL(request.headers.get('referer') || '')
		return await redirectWithToast(redirectUrl.pathname, {
			status: 'error',
			title: 'Error',
			description:
				process.env.NODE_ENV === 'development'
					? error.message
					: 'Something went wrong while importing contacts from your CRM. Please try again or contact us',
		})
	}
}
