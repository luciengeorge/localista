import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Channel,
	Reference,
	Relativeness,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {type LinksFunction, type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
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
	}
}

export {action}

export default function BlastEmail() {
	const {event, emailAccounts, defaultEmailAccountId} =
		useLoaderData<typeof loader>()

	const [form, fields] = useForm({
		id: 'blast-email-new',
		constraint: getZodConstraint(TemplateFormSchema),
		defaultValue: {
			eventId: event.id,
			channel: Channel.EMAIL,
			type: TemplateType.BLAST,
			emailAccountId: defaultEmailAccountId,
			relativeness: Relativeness.NOW,
			days: 0,
			timeRelation: TimeRelation.BEFORE,
			reference: Reference.EVENT_START,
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
					label={'Create new email'}
					defaultEmailAccountId={defaultEmailAccountId}
				/>
			</div>
		</Form>
	)
}
