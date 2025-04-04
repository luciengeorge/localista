import {invariantResponse} from '@epic-web/invariant'
import {AlertCircleIcon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import {Channel, ReviewStatus, TemplateType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {redirect, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useQueryState} from 'nuqs'
import {match} from 'ts-pattern'
import {z} from 'zod'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import {EmailTemplate} from '~/components/email_template'
import {TemplateNav} from '~/components/template-nav'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {useIsMobile} from '~/hooks/use-mobile'
import {upsertCommunicationTask} from '~/tasks/upsert-communication-task'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {isAccountValid} from '~/utils/communication/email-engine/helpers.server'
import {CAMPAIGN_TEMPLATES} from '~/utils/communication/emails/schemas'
import {
	channelKey,
	eventIdKey,
	skippedKey,
	templateSessionStorage,
	typeKey,
} from '~/utils/cookies/template.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {parseEmailTemplateData} from '~/utils/events/campaigns/templates/helpers.server'
import {
	SlugSchema,
	TemplateTypeSchema,
} from '~/utils/events/campaigns/templates/schemas'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {chunk} from '~/utils/misc/array'
import {cn} from '~/utils/misc/misc'
import {TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/providers/trigger.server'

export const CommTypeSchema = z.enum(['automated', 'campaign'])

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.slug,
	actions: (data: LoaderReturnType) => [
		{
			label: 'Communication summary',
			to: `/events/${data.event.id}/communication/summary`,
		},
	],
}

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
			content: `https://app.localista.ai/events/${data?.event.id}/communication/${data?.slug}`,
		},
	]
}

export const links: LinksFunction = () => {
	return [
		{rel: 'stylesheet', href: campaignFormStylesheetUrl},
		{rel: 'stylesheet', href: mailyStylesheet},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		user,
		client: {id: clientId},
	} = await requireUser(request)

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
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
						take: 1,
					},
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
							accountId: true,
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
	const commType = url.searchParams.get('commType')

	if (!commType) {
		throw redirect(
			`/events/${eventId}/communication/${result.data}?commType=${
				event.waitlistEnabledAt
					? CommTypeSchema.Values.automated
					: CommTypeSchema.Values.campaign
			}`,
		)
	}
	const commTypeResult = CommTypeSchema.safeParse(commType)
	invariantResponse(commTypeResult.success, 'Invalid commType', {status: 400})

	if (
		commTypeResult.data === CommTypeSchema.Values.automated &&
		!event.waitlistEnabledAt
	) {
		throw redirect(
			`/events/${eventId}/communication/${result.data}?commType=${CommTypeSchema.Values.campaign}`,
		)
	}

	const tab =
		url.searchParams.get('tab') ||
		(commTypeResult.data === CommTypeSchema.Values.automated
			? TemplateType.WAITLIST
			: TemplateType.INVITATION)
	const tabResult = TemplateTypeSchema.safeParse(tab)
	invariantResponse(tabResult.success, 'Invalid tab', {status: 400})

	const template = await prisma.template.findFirst({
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
			emailAccountId: true,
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

	const allEmailAccounts = await prisma.emailAccount.findMany({
		where: {user: {clientId}},
		select: {
			id: true,
			email: true,
			accountId: true,
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
		},
	})

	const emailAccounts = await Promise.all(
		allEmailAccounts.map(async account => ({
			account,
			isValid: await isAccountValid(account.accountId),
		})),
	).then(results =>
		results.filter(({isValid}) => isValid).map(({account}) => account),
	)

	const defaultEmailAccount = event.client.defaultEmailAccount
	const isDefaultEmailAccountValid = await isAccountValid(
		defaultEmailAccount?.accountId,
	)

	return {
		slug: result.data,
		template,
		event,
		user,
		tab: tabResult.data,
		templates,
		skippedTemplateSelection,
		emailAccounts,
		defaultEmailAccountId: isDefaultEmailAccountValid
			? defaultEmailAccount?.id
			: emailAccounts[0]?.id,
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
					sendAt: true,
					days: true,
					timeRelation: true,
					reference: true,
					relativeness: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const submission = await parseEmailTemplateData(formData, event)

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

	const {intent: _intent, ...templateData} = submission.value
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
	const [commType] = useQueryState('commType', {
		defaultValue: event.waitlistEnabledAt
			? TemplateType.WAITLIST
			: TemplateType.INVITATION,
	})
	const defaultTemplate =
		commType === CommTypeSchema.Values.automated
			? TemplateType.WAITLIST
			: TemplateType.INVITATION
	const [currentTab] = useQueryState('tab', {
		defaultValue: defaultTemplate,
	})
	const currentTabEnum = TemplateTypeSchema.safeParse(currentTab)
	const result = currentTabEnum.success ? currentTabEnum.data : defaultTemplate

	return (
		<div className="grow">
			<Alert variant="warning" className="mb-4">
				<AlertCircleIcon className="w-4 h-auto aspect-square" />
				<AlertTitle>Warning</AlertTitle>
				<AlertDescription>
					Before launching your campaign, ensure all necessary blocks
					(invitation, follow-up, reminder, and/or additional follow-ups) are
					included. While you can edit templates later, new blocks cannot be
					added after launch.
				</AlertDescription>
			</Alert>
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
