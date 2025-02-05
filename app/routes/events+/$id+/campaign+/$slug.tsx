import {parseWithZod} from '@conform-to/zod'
import {TZDate} from '@date-fns/tz'
import {invariantResponse} from '@epic-web/invariant'
import {
	Channel,
	Reference,
	Relativeness,
	ReviewStatus,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {add, isBefore} from 'date-fns'
import {useQueryState} from 'nuqs'
import {match} from 'ts-pattern'
import {z} from 'zod'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import {EmailTemplate} from '~/components/email_template'
import {TemplateNav} from '~/components/template-nav'
import {useIsMobile} from '~/hooks/use-mobile'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
import {setAppsignalError} from '~/utils/appsignal.server'
import {chunk} from '~/utils/array'
import {requireUser} from '~/utils/auth.server'
import {
	channelKey,
	eventIdKey,
	skippedKey,
	templateSessionStorage,
	typeKey,
} from '~/utils/cookies/template.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/emails/schemas'
import {validatePostRequest} from '~/utils/forms.server'
import {cn} from '~/utils/misc'
import {TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/trigger.server'

export const sampleData = {
	firstName: 'Austin',
	lastName: 'Evans',
	eventName: 'Localista Launch Party',
	eventDescription: 'Localista is excited to announce...',
	eventLocation: '123 Main St, Anytown, USA',
	eventLink: `https://app.localista.ai/events/p/<eventId>`,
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
	breadcrumb: (data: LoaderReturnType) => data.slug,
	actions: (data: LoaderReturnType) => [
		{
			label: 'Campaign summary',
			to: `/events/${data.event.id}/campaign/summary`,
		},
	],
}

export const TemplateFormSchema = z.object({
	type: z.nativeEnum(TemplateType),
	body: z.string(),
	rawBody: z.string(),
	subject: z.string().transform(value => value.trim()),
	previewText: z.string().transform(value => value.trim()),
	channel: z.nativeEnum(Channel),
	eventId: z.string(),
	relativeness: z.nativeEnum(Relativeness).optional(),
	days: z.number().optional(),
	timeRelation: z.nativeEnum(TimeRelation).optional(),
	reference: z.nativeEnum(Reference).optional(),
	sendAt: z.date().optional(),
})

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export function getCommunicationChannel(
	slug: z.infer<typeof SlugSchema>,
): Channel {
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
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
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
			content: `https://app.localista.ai/events/${data?.event.id}/campaign/${data?.slug}`,
		},
	]
}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user} = await requireUser(request)

	const slug = params.slug
	invariantResponse(slug, 'Slug is required', {status: 400})

	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
			description: true,
			startDate: true,
			endDate: true,
			timezone: true,
			externalLandingPageUrl: true,
			waitlistEnabledAt: true,
			templates: {
				select: {
					type: true,
				},
			},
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
					defaultEmailAccount: {
						select: {
							id: true,
							email: true,
							user: {
								select: {
									firstName: true,
									lastName: true,
								},
							},
						},
					},
					customFields: {
						select: {
							id: true,
							name: true,
							defaultData: true,
							datatype: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	const url = new URL(request.url)
	const tab =
		url.searchParams.get('tab') ||
		(event.waitlistEnabledAt ? TemplateType.WAITLIST : TemplateType.INVITATION)
	const tabResult = TemplateTypeSchema.safeParse(tab)
	invariantResponse(tabResult.success, 'Invalid tab', {status: 400})

	const template = await prisma.template.findUnique({
		where: {
			eventId_type_channel: {
				channel: getCommunicationChannel(result.data),
				eventId,
				type: tabResult.data,
			},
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
		},
	})

	const templates = template
		? []
		: await prisma.template.findMany({
				where: {
					eventId: null,
					type: null,
					NOT: {
						name: null,
					},
				},
			})

	const templateSession = await templateSessionStorage.getSession(
		request.headers.get('cookie'),
	)
	const skippedTemplateSelection =
		templateSession.get(skippedKey) &&
		templateSession.get(eventIdKey) === event.id &&
		templateSession.get(channelKey) === getCommunicationChannel(result.data) &&
		templateSession.get(typeKey) === tabResult.data

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {userId: user.id},
			select: {
				id: true,
				email: true,
				user: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
			},
		}))

	return {
		slug: result.data,
		template,
		event,
		user,
		tab: tabResult.data,
		templates,
		skippedTemplateSelection,
		emailAccount,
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
			startDate: true,
			endDate: true,
			templates: {
				select: {
					type: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const submission = await parseWithZod(formData, {
		schema: TemplateFormSchema.transform(async (data, ctx) => {
			if (data.relativeness === Relativeness.ON && !data.sendAt) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Send at is required',
					path: ['sendAt'],
				})
				return z.NEVER
			}
			if (
				data.relativeness === Relativeness.ON &&
				data.sendAt &&
				isBefore(data.sendAt, new Date())
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Send at cannot be in the past',
					path: ['sendAt'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.days) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Days is required',
					path: ['days'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.timeRelation) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Time relation is required',
					path: ['timeRelation'],
				})
				return z.NEVER
			}
			if (data.relativeness === Relativeness.IN && !data.reference) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Reference is required',
					path: ['reference'],
				})
				return z.NEVER
			}

			if (
				(data.reference === Reference.INVITATION_EMAIL &&
					data.type === TemplateType.INVITATION) ||
				(data.reference === Reference.FOLLOW_UP_EMAIL &&
					data.type === TemplateType.FOLLOW_UP)
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Template cannot reference itself',
					path: ['reference'],
				})
				return z.NEVER
			}
			if (
				data.reference === Reference.FOLLOW_UP_EMAIL &&
				data.type === TemplateType.INVITATION
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invitation template cannot reference follow up template',
					path: ['reference'],
				})
				return z.NEVER
			}
			const existingInvitationTemplate = event.templates.find(
				t => t.type === TemplateType.INVITATION,
			)
			if (
				data.reference === Reference.INVITATION_EMAIL &&
				!existingInvitationTemplate
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invitation template is required',
					path: ['reference'],
				})
				return z.NEVER
			}
			const existingFollowUpTemplate = event.templates.find(
				t => t.type === TemplateType.FOLLOW_UP,
			)
			if (
				data.reference === Reference.FOLLOW_UP_EMAIL &&
				!existingFollowUpTemplate
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Follow up template is required',
					path: ['reference'],
				})
				return z.NEVER
			}

			if (data.type === TemplateType.POST_EVENT) {
				if (
					data.relativeness === Relativeness.NOW &&
					isBefore(new Date(), event.endDate)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}

				if (
					data.relativeness === Relativeness.ON &&
					data.sendAt &&
					isBefore(data.sendAt, event.endDate)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}
				if (
					data.relativeness === Relativeness.IN &&
					data.timeRelation === TimeRelation.BEFORE &&
					(data.reference === Reference.EVENT_START ||
						data.reference === Reference.EVENT_END)
				) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'Post event template cannot be sent before the event ends',
						path: ['relativeness'],
					})
					return z.NEVER
				}

				if (
					data.relativeness === Relativeness.IN &&
					data.timeRelation === TimeRelation.AFTER &&
					data.reference === Reference.EVENT_START
				) {
					const scheduledAt = add(event.startDate, {days: data.days})
					if (isBefore(scheduledAt, event.endDate)) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message:
								'Post event template cannot be sent before the event ends',
							path: ['relativeness'],
						})
						return z.NEVER
					}
				}
			}
			const existingTemplate = await prisma.template.findUnique({
				where: {
					eventId_type_channel: {
						eventId,
						channel: data.channel,
						type: data.type,
					},
				},
				select: {id: true},
			})

			const rawBody = data.rawBody ? JSON.parse(data.rawBody) : undefined
			const body = data.body?.trim().replace(/\n/g, '')
			const sendAtTz = data.sendAt
				? new TZDate(data.sendAt, event.timezone)
				: null
			const sendAtUtc = sendAtTz ? new Date(sendAtTz.toUTCString()) : null
			return {
				...data,
				id: existingTemplate?.id,
				sendAt: sendAtUtc,
				body,
				rawBody: {...rawBody, html: body},
			}
		}),
		async: true,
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
					description: 'Failed to save template',
				}),
			},
		)
	}

	const templateData = submission.value
	const slug = params.slug
	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	const guests = await prisma.guest.findMany({
		where: {
			eventId,

			OR: [
				{
					event: {waitlistEnabledAt: {not: null}},
					reviewStatus: ReviewStatus.APPROVED,
				},
				{event: {waitlistEnabledAt: null}},
			],
		},
		select: {
			id: true,
			channel: true,
		},
	})

	try {
		const template = await prisma.template.upsert({
			where: {id: templateData.id || '__new_template__'},
			create: templateData,
			update: templateData,
			select: {
				id: true,
				channel: true,
				type: true,
			},
		})

		if (
			template?.type &&
			CAMPAIGN_TEMPLATES.includes(template.type) &&
			guests.length > 0
		) {
			const guestChunks = chunk<(typeof guests)[number]>(
				guests,
				TRIGGER_BATCH_SIZE_LIMIT,
			)
			for (const guestChunk of guestChunks) {
				await upsertCommunicationTask.batchTrigger(
					guestChunk
						.filter(guest => guest.channel === template.channel)
						.map(guest => ({
							payload: {
								guestId: guest.id,
								templateId: template.id,
							},
						})),
				)
			}
		}
	} catch (e) {
		setAppsignalError(e)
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
					description: 'Failed to save template',
				}),
			},
		)
	}

	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Templates saved',
			description: 'Your template was saved successfully',
		}),
	})
}

export default function Template() {
	const {slug, event, templates, template, skippedTemplateSelection} =
		useLoaderData<typeof loader>()
	const isMobile = useIsMobile()
	const defaultTemplate = event.waitlistEnabledAt
		? TemplateType.WAITLIST
		: TemplateType.INVITATION
	const [currentTab] = useQueryState('tab', {
		defaultValue: defaultTemplate,
	})
	const currentTabEnum = TemplateTypeSchema.safeParse(currentTab)
	const result = currentTabEnum.success ? currentTabEnum.data : defaultTemplate

	return (
		<div className="grow">
			<div className={cn('border rounded-xl', {'grid grid-cols-8': !isMobile})}>
				<TemplateNav
					waitlistEnabled={!!event.waitlistEnabledAt}
					templateTypes={
						event.templates.map(t => t.type).filter(Boolean) as TemplateType[]
					}
				/>
				<div
					className={cn('col-span-6 p-6', {
						'grid grid-cols-1 lg:grid-cols-7':
							template?.id ||
							templates.length === 0 ||
							skippedTemplateSelection,
					})}
				>
					<div className="col-span-1 lg:col-span-5 lg:col-start-2">
						<div className="flex flex-col items-center w-full">
							{match(slug)
								.with(SlugSchema.Enum.email, () => (
									<EmailTemplate type={result} />
								))
								.otherwise(slug => (
									<div className="flex justify-center items-center grow">
										<h1>{slug} templates are not supported yet 🚧</h1>
									</div>
								))}
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}
