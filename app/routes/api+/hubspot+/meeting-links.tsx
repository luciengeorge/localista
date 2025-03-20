import {
	data,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {HubspotClient} from '~/utils/hubspot/api-client.server'

import {parseWithZod} from '@conform-to/zod'
import {z} from 'zod'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {
	HubspotCreateMeetingLinkSchema,
	HubspotExtraAuthSchema,
} from '~/utils/hubspot/schemas'

export async function loader({request}: LoaderFunctionArgs) {
	const {client, user} = await requireUser(request)
	const connection = await prisma.connection.findFirst({
		where: {
			clientId: client.id,
			providerName: HUBSPOT_PROVIDER_NAME,
		},
		select: {
			id: true,
			providerId: true,
		},
	})
	if (!connection) {
		return data(
			{status: 'error', message: 'You are not connected to Hubspot'} as const,
			{status: 400},
		)
	}
	try {
		const hubspotClient = new HubspotClient(connection.providerId)
		const meetingLinks = await hubspotClient.getMeetingLinks()
		const dbMeetingLinks = await prisma.meetingLink.findMany({
			where: {
				userId: user.id,
				connectionId: connection.id,
				providerId: {
					in: meetingLinks.map(meetingLink => meetingLink.id),
				},
			},
			select: {
				providerId: true,
			},
		})
		const meetingLinksWithoutDuplicates = meetingLinks.filter(
			meetingLink =>
				!dbMeetingLinks.some(
					dbMeetingLink => dbMeetingLink.providerId === meetingLink.id,
				),
		)
		const events = await prisma.event.findMany({
			where: {
				clientId: client.id,
				endDate: {
					gte: new Date(),
				},
			},
			select: {
				id: true,
				title: true,
			},
		})
		return data(
			{
				status: 'success',
				result: {meetingLinks: meetingLinksWithoutDuplicates, events},
			} as const,
			{
				status: 200,
			},
		)
	} catch (error) {
		return data(
			{status: 'error', message: 'Failed to fetch meeting links'} as const,
			{status: 500},
		)
	}
}

export async function action({request}: ActionFunctionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: HubspotCreateMeetingLinkSchema.transform(async (data, ctx) => {
			const connection = await prisma.connection.findFirst({
				where: {
					clientId: client.id,
					providerName: HUBSPOT_PROVIDER_NAME,
				},
				select: {
					id: true,
					providerId: true,
					providerName: true,
					extra: true,
				},
			})
			if (!connection) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'You are not connected to Hubspot',
					path: [''],
				})
				return z.NEVER
			}

			const event = await prisma.event.findUnique({
				where: {
					id: data.eventId,
					clientId: client.id,
				},
				select: {
					id: true,
				},
			})
			if (!event) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Event not found',
					path: ['eventId'],
				})
				return z.NEVER
			}
			try {
				const hubspotClient = new HubspotClient(connection.providerId)
				const meetingLinks = await hubspotClient.getMeetingLinks()
				const meetingLink = meetingLinks.find(
					meetingLink => meetingLink.id === data.meetingLinkId,
				)
				if (!meetingLink) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Meeting link not found',
						path: ['meetingLinkId'],
					})
					return z.NEVER
				}
				return {meetingLink, connection, event, ...data}
			} catch (error) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Failed to fetch meeting links',
					path: [''],
				})
				return z.NEVER
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {meetingLink, connection, event} = submission.value

	const connectionExtra =
		connection.providerName === HUBSPOT_PROVIDER_NAME
			? HubspotExtraAuthSchema.safeParse(connection.extra)
			: null
	const organizationId = connectionExtra?.success
		? connectionExtra.data.portalId.toString()
		: null
	await prisma.meetingLink.upsert({
		where: {
			providerId: meetingLink.id,
		},
		update: {
			userId: user.id,
			providerId: meetingLink.id,
			eventId: event.id,
			slug: meetingLink.slug,
			name: meetingLink.name,
			link: meetingLink.link,
			type: meetingLink.type,
			organizerUserId: meetingLink.organizerUserId,
			organizationId,
			connectionId: connection.id,
		},
		create: {
			userId: user.id,
			providerId: meetingLink.id,
			eventId: event.id,
			slug: meetingLink.slug,
			name: meetingLink.name,
			link: meetingLink.link,
			type: meetingLink.type,
			organizerUserId: meetingLink.organizerUserId,
			organizationId,
			connectionId: connection.id,
		},
	})

	return data({status: 'success'} as const, {
		status: 200,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Meeting link added',
			description: 'The meeting link has been added to your account',
		}),
	})
}
