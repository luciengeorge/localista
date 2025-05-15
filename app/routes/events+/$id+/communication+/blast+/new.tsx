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
import {useActionData} from 'react-router'
import {
	Channel,
	Reference,
	Relativeness,
	TemplateType,
	TimeRelation,
} from '~/prisma/client'
import type {Route} from './+types/new'
import {action} from './route'

export const links: Route.LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'New',
}

export async function loader({request, params}: Route.LoaderArgs) {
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
		isDefaultEmailAccountValid,
	}
}

export {action}

export default function BlastEmail({loaderData}: Route.ComponentProps) {
	const {event, emailAccounts, defaultEmailAccountId} = loaderData
	const actionData = useActionData<typeof action>()

	const [form, fields] = useForm({
		id: 'blast-email-new',
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		defaultValue: {
			eventId: event.id,
			channel: Channel.EMAIL,
			type: TemplateType.BLAST,
			emailAccountId: defaultEmailAccountId,
			relativeness: Relativeness.NOW,
			days: 0,
			timeRelation: TimeRelation.BEFORE,
			reference: Reference.EVENT_START,
			guestIds: [],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	const context = 'automated'

	return (
		<div className="relative w-full h-full flex flex-col">
			<span className="text-xl font-semibold mb-4">Create new blast email</span>
			<Form {...getFormProps(form)} method="POST" className="h-full">
				<EmailTemplateFieldset
					fields={fields}
					form={form}
					context={context}
					type={TemplateType.BLAST}
					event={event}
					emailAccounts={emailAccounts}
					label=""
				/>
			</Form>
		</div>
	)
}
