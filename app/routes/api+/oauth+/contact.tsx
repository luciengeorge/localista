import {redirect, type ActionFunctionArgs} from '@remix-run/node'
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
		const {client} = await requireUser(request)
		const body = await request.json()
		ContactZodSchema.parse(body.crmData)

		await prisma.$transaction(async prisma => {
			await Promise.all(
				body.crmData.map((item: Contact[0]) =>
					prisma.contact.upsert({
						where: {
							clientId_email: {
								clientId: client.id,
								email: item.email.toLowerCase().trim(),
							},
						},
						create: {
							...item,
							clientId: client.id,
							email: item.email.toLowerCase().trim(),
							crmProvider: item.crmProvider.toUpperCase() as
								| 'SALESFORCE'
								| 'HUBSPOT',
							guests: {
								create: {
									eventId: body.eventId,
								},
							},
						},
						update: {
							...item,
							clientId: client.id,
							email: item.email.toLowerCase().trim(),
							crmProvider: item.crmProvider.toUpperCase() as
								| 'SALESFORCE'
								| 'HUBSPOT',
							guests: {
								create: {
									eventId: body.eventId,
								},
							},
						},
					}),
				),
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
