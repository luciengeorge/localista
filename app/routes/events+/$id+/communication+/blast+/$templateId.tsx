import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Channel,
	type Event,
	Reference,
	Relativeness,
	type Template,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {type LinksFunction, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {add, sub} from 'date-fns'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import {EmailTemplateFieldset} from '~/components/email_template_fieldset'
import {Form} from '~/components/forms'
import {requireUser} from '~/utils/auth/auth.server'
import {isAccountValid} from '~/utils/communication/email-engine/helpers.server'
import {prisma} from '~/utils/data/db.server'
import {TemplateFormSchema} from '~/utils/events/campaigns/templates/schemas'
import {action} from './route'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'Blast',
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client: {id: clientId},
	} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required')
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

	const templateRaw = await prisma.template.findUnique({
		where: {
			id: params.templateId,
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
		},
	})
	invariantResponse(templateRaw, 'Template not found', {status: 404})
	const template = {
		...templateRaw,
		computedSendAt: getSendAt(templateRaw, event),
	}
	const templateSent =
		!!template?.computedSendAt &&
		new Date().getTime() > template.computedSendAt.getTime()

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

	const emailAccounts = (
		await prisma.emailAccount.findMany({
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
	).filter(async e => await isAccountValid(e.accountId))
	const defaultEmailAccountId = event.client.defaultEmailAccount?.accountId

	return {
		event,
		defaultEmailAccountId,
		emailAccounts,
		template,
		templateSent,
	}
}

export {action}

export default function BlastEmail() {
	const {event, emailAccounts, defaultEmailAccountId, template, templateSent} =
		useLoaderData<typeof loader>()

	const [form, fields] = useForm({
		id: `blast-email-${template.id}`,
		constraint: getZodConstraint(TemplateFormSchema),
		defaultValue: {
			eventId: event.id,
			channel: Channel.EMAIL,
			type: TemplateType.BLAST,
			emailAccountId: template?.emailAccountId || defaultEmailAccountId,
			relativeness: template?.relativeness || Relativeness.NOW,
			days: template?.days || 0,
			timeRelation: template?.timeRelation || TimeRelation.BEFORE,
			reference: template?.reference || Reference.EVENT_START,
			sendAt: template?.sendAt ? template.sendAt.toISOString() : undefined,
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
			body: template?.body || '',
			subject: template?.subject || '',
			previewText: template?.previewText || '',
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	return (
		<Form {...getFormProps(form)} method="POST">
			<div className="flex flex-col gap-6">
				<EmailTemplateFieldset
					fields={fields}
					type={TemplateType.BLAST}
					event={event}
					emailAccounts={emailAccounts}
					label={'Email'}
					defaultEmailAccountId={defaultEmailAccountId}
					templateId={template.id}
					locked={templateSent}
				/>
			</div>
		</Form>
	)
}
