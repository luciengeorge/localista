import campaignFormStylesheetUrl from '@/assets/stylesheets/campaigns/form.css?url'
import {EmailTemplateFieldset} from '@/components/email-template-fieldset'
import {Form} from '@/components/forms'
import {requireUser} from '@/utils/auth/auth.server'
import {isAccountValid} from '@/utils/communication/email-engine/helpers.server'
import {prisma} from '@/utils/data/db.server'
import {TemplateFormSchema} from '@/utils/events/campaigns/templates/schemas'
import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {add, sub} from 'date-fns'
import {useActionData} from 'react-router'
import {
	Channel,
	type Event,
	Reference,
	Relativeness,
	Segmentation,
	type Template,
	TemplateType,
	TimeRelation,
} from '~/prisma/client'
import type {Route} from './+types/$templateId'
import {action} from './route'

export const links: Route.LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'Edit',
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required')
	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId},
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

	const templateRaw = await prisma.template.findUnique({
		where: {
			id: params.templateId,
			eventId: event.id,
		},
		select: {
			id: true,
			channel: true,
			type: true,
			sendAt: true,
			days: true,
			timeRelation: true,
			reference: true,
			relativeness: true,
			createdAt: true,
			rawBody: true,
			body: true,
			emailAccountId: true,
			subject: true,
			previewText: true,
			segmentation: true,
			blastSentAt: true,
			guestIds: true,
		},
	})
	invariantResponse(templateRaw, 'Template not found', {status: 404})
	const template = {
		...templateRaw,
		computedSendAt: getSendAt(templateRaw, event),
	}

	function getSendAt(
		template: Pick<
			Template,
			| 'sendAt'
			| 'relativeness'
			| 'reference'
			| 'timeRelation'
			| 'days'
			| 'createdAt'
		>,
		ev: Pick<Event, 'startDate' | 'endDate'>,
	) {
		const {
			sendAt: rawSendAt,
			relativeness,
			reference,
			timeRelation,
			days,
			createdAt,
		} = template
		let sendAt = null
		if (relativeness === Relativeness.ON && rawSendAt) {
			sendAt = rawSendAt
		} else if (relativeness === Relativeness.NOW) {
			sendAt = createdAt
		} else if (relativeness === Relativeness.IN && days) {
			let baseDate
			if (reference === Reference.EVENT_START) {
				baseDate = ev.startDate
			} else if (reference === Reference.EVENT_END) {
				baseDate = ev.endDate
			}
			if (baseDate && timeRelation === TimeRelation.BEFORE) {
				sendAt = sub(baseDate, {days})
			} else if (baseDate && timeRelation === TimeRelation.AFTER) {
				sendAt = add(baseDate, {days})
			}
		}

		return sendAt
	}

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
		event,
		defaultEmailAccountId: isDefaultEmailAccountValid
			? defaultEmailAccount?.id
			: emailAccounts[0]?.id,
		emailAccounts,
		template,
	}
}

export {action}

export default function BlastEmail({loaderData}: Route.ComponentProps) {
	const {event, emailAccounts, defaultEmailAccountId, template} = loaderData
	const actionData = useActionData<typeof action>()

	const [form, fields] = useForm({
		id: `blast-email-${template.id}`,
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		defaultValue: {
			eventId: event.id,
			channel: Channel.EMAIL,
			type: TemplateType.BLAST,
			id: template.id,
			emailAccountId: template?.emailAccountId || defaultEmailAccountId,
			relativeness: template?.relativeness || Relativeness.NOW,
			days: template?.days || 0,
			timeRelation: template?.timeRelation || TimeRelation.BEFORE,
			reference: template?.reference || Reference.EVENT_START,
			segmentation: template?.segmentation || Segmentation.ALL,
			sendAt: template?.sendAt ? template.sendAt.toISOString() : undefined,
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
			body: template?.body || '',
			subject: template?.subject || '',
			previewText: template?.previewText || '',
			guestIds: template?.guestIds?.map(id => ({id})) || [],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	const context = 'automated'

	return (
		<div className="relative w-full h-full flex flex-col">
			<span className="text-xl font-semibold mb-4">Email</span>
			<Form {...getFormProps(form)} method="POST" className="h-full">
				<EmailTemplateFieldset
					fields={fields}
					context={context}
					form={form}
					type={TemplateType.BLAST}
					event={event}
					emailAccounts={emailAccounts}
					label={''}
					templateId={template.id}
					locked={!!template.blastSentAt}
				/>
			</Form>
		</div>
	)
}
