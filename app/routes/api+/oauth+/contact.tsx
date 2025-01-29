import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library'
import { redirect, type ActionFunctionArgs } from '@remix-run/node'
import { z } from 'zod'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import { requireUser } from '~/utils/auth.server'
import { prisma } from '~/utils/db.server.ts'
import { redirectWithToast } from '~/utils/cookies/toast.server.ts'

export const ContactZodSchema = z.array(
	z.object({
		email: z.string().email(),
		firstName: z.string(),
		lastName: z.string(),
		crmId: z.string(),
		crmProvider: z.enum([SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME]),
	}),
)
export type Contact = z.infer<typeof ContactZodSchema>

export async function action({ request }: ActionFunctionArgs) {
	try {
		const { client } = await requireUser(request)
		const body = await request.json()
		console.log(body);
		ContactZodSchema.parse(body.crmData)

		await prisma.$transaction(async prisma => {
			await Promise.all(
				body.crmData.map((item: Contact[0]) =>
					prisma.contact.upsert({
						where: {
							clientId_email: {
								clientId: client.id,
								email: item.email,
							},
						},
						create: {
							...item,
							clientId: client.id,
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
	} catch (error: Error | PrismaClientKnownRequestError | any) {
		const redirectUrl = new URL(request.headers.get('referer') || '');
		return await redirectWithToast(redirectUrl.pathname, {
			status: 'error',
			title: 'Error',
			description:
				process.env.NODE_ENV === 'development'
					? error.message
					: 'Oupss something went wrong, please try again or contact us',
		})
	}
}
