import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel, type Prisma, type Template, TemplateType} from '@prisma/client'
import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {EmailTemplates} from '~/components/email_templates'
import {createCommunicationTask} from '~/tasks/create_communication_task'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {createToastHeaders} from '~/utils/toast.server'

export const sampleData = {
	firstName: 'Austin',
	lastName: 'Evans',
	eventName: 'Localista Launch Party',
	eventDescription: 'Localista is excited to announce...',
	eventLocation: '123 Main St, Anytown, USA',
	eventLink: 'https://app.localista.ai/events/p/<eventId>',
	eventStartDate: 'Wednesday, June 12, 2024',
	eventEndDate: 'Wednesday, June 12, 2024',
	eventStartTime: '7:00 PM',
	eventEndTime: '10:00 PM',
}

export const SlugSchema = z.enum([
	'instagram',
	'email',
	'whatsapp',
	'linkedin',
	'telegram',
	'twitter',
	'sms',
])

export const handle = {
	breadcrumb: ({slug}: {slug: string}) => <span>{slug}</span>,
}

export const TemplateSchema = z.object({
	id: z.string().optional(),
	type: z.nativeEnum(TemplateType),
	body: z.string().optional(),
	rawBody: z.string().optional(),
	subject: z.string().optional(),
	previewText: z.string().optional(),
	channel: z.nativeEnum(Channel),
	eventId: z.string(),
})

export const TemplateFormSchema = z.object({
	templates: z.array(TemplateSchema).length(2),
})

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export function getDefaultTemplatesValue(
	templates: LoaderReturnType['data']['templates'],
	slug: z.infer<typeof SlugSchema>,
	eventId: string,
) {
	if (templates.length === 2)
		return templates.map(template => ({
			...template,
			rawBody: template.rawBody ? JSON.stringify(template.rawBody) : undefined,
		}))
	if (templates.length === 1) {
		const existingTemplate = templates[0]
		const newTemplate = {
			id: null,
			type:
				existingTemplate.type === TemplateType.INVITATION
					? TemplateType.FOLLOW_UP
					: TemplateType.INVITATION,
			body: null,
			rawBody: null,
			channel: getCommunicationChannel(slug),
			subject: null,
			previewText: null,
			eventId,
		}
		return existingTemplate.type === TemplateType.INVITATION
			? [
					{
						...existingTemplate,
						rawBody: existingTemplate.rawBody
							? JSON.stringify(existingTemplate.rawBody)
							: null,
					},
					newTemplate,
				]
			: [
					newTemplate,
					{
						...existingTemplate,
						rawBody: existingTemplate.rawBody
							? JSON.stringify(existingTemplate.rawBody)
							: null,
					},
				]
	}

	return [
		{
			id: null,
			type: TemplateType.INVITATION,
			body: null,
			rawBody: null,
			subject: null,
			previewText: null,
			channel: getCommunicationChannel(slug),
			eventId,
		},
		{
			id: null,
			type: TemplateType.FOLLOW_UP,
			body: null,
			rawBody: null,
			subject: null,
			previewText: null,
			channel: getCommunicationChannel(slug),
			eventId,
		},
	]
}

function getCommunicationChannel(slug: z.infer<typeof SlugSchema>): Channel {
	switch (slug) {
		case SlugSchema.Enum.instagram:
			return Channel.INSTAGRAM
		case SlugSchema.Enum.email:
			return Channel.EMAIL
		case SlugSchema.Enum.whatsapp:
			return Channel.WHATSAPP
		case SlugSchema.Enum.linkedin:
			return Channel.LINKEDIN
		case SlugSchema.Enum.telegram:
			return Channel.TELEGRAM
		case SlugSchema.Enum.twitter:
			return Channel.TWITTER
		case SlugSchema.Enum.sms:
			return Channel.SMS
		default:
			invariantResponse(false, 'Invalid slug', {status: 400})
	}
}

export const loader = defineLoader(async ({request, params}) => {
	const {user} = await requireUser(request)

	const slug = params.slug
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	invariantResponse(slug, 'Slug is required', {status: 400})
	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
			description: true,
			startDate: true,
			endDate: true,
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
				},
			},
			client: {
				select: {
					slug: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	const templates = await prisma.template.findMany({
		where: {
			channel: getCommunicationChannel(result.data),
			eventId,
		},
		select: {
			id: true,
			type: true,
			body: true,
			rawBody: true,
			channel: true,
			eventId: true,
			subject: true,
			previewText: true,
		},
	})

	return data({
		slug: result.data,
		templates,
		event,
		userId: user.id,
	})
})

export const action = defineAction(async ({request, params}) => {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = parseWithZod(formData, {
		schema: TemplateFormSchema.transform((data, ctx) => {
			for (const [index, template] of data.templates.entries()) {
				if (
					template.channel === Channel.EMAIL &&
					Boolean(template.body && !template.subject)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Subject is required',
						path: ['templates', index, 'subject'],
					})
					return z.NEVER
				}
			}
			return {
				templates: data.templates
					.map(template => {
						const rawBody = template.rawBody
							? JSON.parse(template.rawBody)
							: undefined
						const body = template.body?.trim().replace(/\n/g, '')
						return {
							...template,
							body,
							rawBody: {...rawBody, html: body},
						}
					})
					.filter(template => template.body) as Array<
					Pick<
						Template,
						| 'id'
						| 'body'
						| 'channel'
						| 'type'
						| 'eventId'
						| 'subject'
						| 'previewText'
					> & {
						rawBody: Prisma.JsonObject
					}
				>,
			}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to save templates',
				}),
			},
		)
	}

	const {templates} = submission.value
	const slug = params.slug
	const eventId = params.id
	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	const guests = await prisma.guest.findMany({
		where: {
			eventId,
		},
		select: {
			id: true,
			channel: true,
		},
	})

	try {
		const savedTemplates = await Promise.all(
			templates.map(async template => {
				return await prisma.template.upsert({
					where: {id: template.id || '__new_template__'},
					create: template,
					update: template,
					select: {
						id: true,
						channel: true,
						type: true,
					},
				})
			}),
		)

		await Promise.all(
			savedTemplates.map(async template => {
				return createCommunicationTask.batchTriggerAndWait(
					guests
						.filter(guest => guest.channel === template.channel)
						.map(guest => ({
							payload: {
								guestId: guest.id,
								templateId: template.id,
								channel: template.channel,
								type: template.type,
							},
						})),
				)
			}),
		)
	} catch {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to save templates',
				}),
			},
		)
	}

	return json({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Templates saved',
			description: 'Your templates have been saved successfully',
		}),
	})
})

export default function Template() {
	const {slug} = useLoaderData<typeof loader>()
	return (
		match(slug)
			// .with(SlugSchema.Enum.instagram, () => (
			// 	<InstagramTemplates slug={slug} eventId={eventId} templates={templates} />
			// ))
			.with(SlugSchema.Enum.email, () => <EmailTemplates />)
			.otherwise(slug => (
				<div className="flex justify-center items-center h-full">
					<h1>{slug} templates are not supported yet 🚧</h1>
				</div>
			))
	)
}
