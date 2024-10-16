import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Channel,
	type Prisma,
	Reference,
	Relativeness,
	Segment,
	type Template,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData, useSearchParams} from '@remix-run/react'
import {captureException} from '@sentry/remix'
import {capitalCase} from 'change-case'
import {format, isBefore} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import {useCallback} from 'react'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {EmailTemplates} from '~/components/email_templates'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {DATE_FORMAT} from '~/routes/events+/__event_form'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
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

export const TemplateTypeSchema = z.nativeEnum(TemplateType)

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
	// segments: z.array(z.nativeEnum(Segment)),
	relativeness: z.nativeEnum(Relativeness).optional(),
	days: z.number().optional(),
	timeRelation: z.nativeEnum(TimeRelation).optional(),
	reference: z.nativeEnum(Reference).optional(),
	sendAt: z.date().optional(),
})

export const TemplateFormSchema = z.object({
	templates: z.array(TemplateSchema),
})

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export function getDefaultTemplatesValue({
	templates,
	slug,
	eventId,
	type,
	timezone,
}: {
	templates: LoaderReturnType['templates']
	slug: z.infer<typeof SlugSchema>
	eventId: string
	type: TemplateType
	timezone: string
}) {
	if (templates.length === 0) {
		return [
			{
				id: null,
				type,
				body: undefined,
				rawBody: undefined,
				subject: null,
				previewText: null,
				channel: getCommunicationChannel(slug),
				segment: Segment.ALL,
				relativeness: Relativeness.NOW,
				timeRelation: undefined,
				days: 0,
				reference: undefined,
				sendAt: new Date(),
				eventId,
			},
		]
	}
	return templates.map(template => ({
		...template,
		sendAt: template.sendAt
			? format(toZonedTime(template.sendAt, timezone), DATE_FORMAT)
			: undefined,
		rawBody: template.rawBody ? JSON.stringify(template.rawBody) : undefined,
	}))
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

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? `${capitalCase(data.slug)} Templates  for  ` + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? `${capitalCase(data?.slug)} Templates  for  ` + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/templates/${data?.slug}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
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
			timezone: true,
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
	const url = new URL(request.url)
	const tab = url.searchParams.get('tab') || TemplateType.INVITATION
	const tabResult = TemplateTypeSchema.safeParse(tab)
	invariantResponse(tabResult.success, 'Invalid tab', {status: 400})

	const templates = await prisma.template.findMany({
		where: {
			channel: getCommunicationChannel(result.data),
			eventId,
			type: tabResult.data,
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
			relativeness: true,
			days: true,
			timeRelation: true,
			reference: true,
			sendAt: true,
			segments: true,
		},
	})

	return {
		slug: result.data,
		templates,
		event,
		userId: user.id,
		tab: tabResult.data,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			timezone: true,
			templates: {
				select: {
					type: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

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
				if (template.relativeness === Relativeness.ON && !template.sendAt) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Send at is required',
						path: ['templates', index, 'sendAt'],
					})
					return z.NEVER
				}
				if (
					template.relativeness === Relativeness.ON &&
					template.sendAt &&
					isBefore(template.sendAt, new Date())
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Send at cannot be in the past',
						path: ['templates', index, 'sendAt'],
					})
					return z.NEVER
				}
				if (template.relativeness === Relativeness.IN && !template.days) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Days is required',
						path: ['templates', index, 'days'],
					})
					return z.NEVER
				}
				if (
					template.relativeness === Relativeness.IN &&
					!template.timeRelation
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Time relation is required',
						path: ['templates', index, 'timeRelation'],
					})
					return z.NEVER
				}
				if (template.relativeness === Relativeness.IN && !template.reference) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Reference is required',
						path: ['templates', index, 'reference'],
					})
					return z.NEVER
				}

				if (
					(template.reference === Reference.INVITATION_EMAIL &&
						template.type === TemplateType.INVITATION) ||
					(template.reference === Reference.FOLLOW_UP_EMAIL &&
						template.type === TemplateType.FOLLOW_UP)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Template cannot reference itself',
						path: ['templates', index, 'reference'],
					})
					return z.NEVER
				}
				if (
					template.reference === Reference.FOLLOW_UP_EMAIL &&
					template.type === TemplateType.INVITATION
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Invitation template cannot reference follow up template',
						path: ['templates', index, 'reference'],
					})
					return z.NEVER
				}
				const existingInvitationTemplate = event.templates.find(
					t => t.type === TemplateType.INVITATION,
				)
				if (
					template.reference === Reference.INVITATION_EMAIL &&
					!existingInvitationTemplate
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Invitation template is required',
						path: ['templates', index, 'reference'],
					})
					return z.NEVER
				}
				const existingFollowUpTemplate = event.templates.find(
					t => t.type === TemplateType.FOLLOW_UP,
				)
				if (
					template.reference === Reference.FOLLOW_UP_EMAIL &&
					!existingFollowUpTemplate
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Follow up template is required',
						path: ['templates', index, 'reference'],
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
							sendAt: template.sendAt
								? fromZonedTime(template.sendAt, event.timezone)
								: null,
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
						| 'relativeness'
						| 'days'
						| 'timeRelation'
						| 'reference'
						| 'sendAt'
					> & {
						rawBody: Prisma.JsonObject
					}
				>,
			}
		}),
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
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
						relativeness: true,
						days: true,
						timeRelation: true,
						reference: true,
						sendAt: true,
					},
				})
			}),
		)

		if (savedTemplates.length > 0 && guests.length > 0) {
			await Promise.all(
				savedTemplates.map(async template => {
					return upsertCommunicationTask.batchTrigger(
						guests
							.filter(guest => guest.channel === template.channel)
							.map(guest => ({
								payload: {
									guestId: guest.id,
									template,
									channel: template.channel,
								},
							})),
					)
				}),
			)
		}
	} catch (e) {
		captureException(e)
		return data(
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

	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Templates saved',
			description: 'Your templates have been saved successfully',
		}),
	})
}

export default function Template() {
	const {slug, tab} = useLoaderData<typeof loader>()
	const tabs = Object.values(TemplateType)
	const [, setSearchParams] = useSearchParams()
	const onValueChange = useCallback(
		(value: string) => {
			setSearchParams({tab: value})
		},
		[setSearchParams],
	)
	return (
		<>
			<Tabs
				defaultValue={tab || tabs[0]}
				onValueChange={onValueChange}
				className="mx-aut flex flex-col gap-4 w-full"
			>
				<TabsList className="bg-background justify-start gap-10">
					{tabs.map(tab => (
						<TabsTrigger
							key={tab}
							value={tab}
							className="border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-semibold rounded-none outline-none"
						>
							{capitalCase(
								tab === TemplateType.POST_EVENT ? 'post event follow up' : tab,
							)}
						</TabsTrigger>
					))}
				</TabsList>
				<TabsContent value={tab} className="outline-none" tabIndex={-1}>
					{match(slug)
						// .with(SlugSchema.Enum.instagram, () => (
						// 	<InstagramTemplates slug={slug} eventId={eventId} templates={templates} type={tab} timezone={event.timezone} />
						// ))
						.with(SlugSchema.Enum.email, () => <EmailTemplates type={tab} />)
						.otherwise(slug => (
							<div className="flex justify-center items-center grow">
								<h1>{slug} templates are not supported yet 🚧</h1>
							</div>
						))}
				</TabsContent>
			</Tabs>
		</>
	)
}
