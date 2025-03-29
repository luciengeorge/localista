import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel, Relativeness, TemplateType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import {EmailTemplateFieldset} from '~/components/email_template_fieldset'
import {Form} from '~/components/forms'
import {H2} from '~/components/ui/heading'
import {useIsMobile} from '~/hooks/use-mobile'
import {requireUser} from '~/utils/auth/auth.server'
import {isAccountValid} from '~/utils/communication/email-engine/helpers.server'
import {prisma} from '~/utils/data/db.server'
import {parseFormSubmission} from '~/utils/events/campaigns/templates/helpers.server'
import {TemplateFormSchema} from '~/utils/events/campaigns/templates/schemas'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {cn} from '~/utils/misc/misc'
import {getData} from '~/utils/web-http/response.server'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user} = await requireUser(request)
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

	// TODO get existing blast templates with stats to be able to list meaningfully in list (left col)

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {userId: user.id},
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
		}))
	const isEmailAccountValid = await isAccountValid(emailAccount?.accountId)

	return {event, emailAccount, isEmailAccountValid}
}

export async function action({request, params}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const {id: eventId} = params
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
	const submission = await parseFormSubmission(formData, event)

	if (submission.status !== 'success') {
		return await getData({
			status: 'error',
			statusCode: 400,
			result: submission.reply(),
			toast: {
				description: 'There was an error creating your one time email',
			},
		})
	}

	return {status: 'error', result: submission.value}
}

export default function BlastEmail() {
	const {event, emailAccount, isEmailAccountValid} =
		useLoaderData<typeof loader>()
	const isMobile = useIsMobile()

	const [form, fields] = useForm({
		id: 'blast-email',
		constraint: getZodConstraint(TemplateFormSchema),
		defaultValue: {
			eventId: event.id,
			channel: Channel.EMAIL,
			type: TemplateType.BLAST,
			relativeness: Relativeness.NOW,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	return (
		<div>
			<H2>One-time emails</H2>
			<div className={cn('border rounded-xl', {'grid grid-cols-8': !isMobile})}>
				<div className="col-span-2 border-r p-6"></div>
				<div className={cn('col-span-6 p-6')}>
					<div className="col-span-1 lg:col-span-5 lg:col-start-2">
						<Form {...getFormProps(form)} method="POST">
							<div className="flex flex-col gap-6">
								<EmailTemplateFieldset
									fields={fields}
									type={TemplateType.BLAST}
									event={event}
									emailAccount={emailAccount}
									isEmailAccountValid={isEmailAccountValid}
								/>
							</div>
						</Form>
					</div>
				</div>
			</div>
		</div>
	)
}
