import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Relativeness, type TemplateType} from '@prisma/client'
import {useActionData, useLoaderData} from '@remix-run/react'
import {
	getCommunicationChannel,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id+/communication+/$slug'
import {TemplateFormSchema} from '~/utils/events/campaigns/templates/schemas'
import {EmailTemplateFieldset} from './email_template_fieldset'
import {Form} from './forms'
import {TemplateSelectionForm} from './template_selection_form'

export function EmailTemplate({type}: {type: TemplateType}) {
	const {
		event,
		emailAccounts,
		defaultEmailAccountId,
		template,
		slug,
		templates,
		skippedTemplateSelection,
	} = useLoaderData<typeof templateLoader>()

	const actionData = useActionData<typeof templatesAction>()
	const [form, fields] = useForm({
		id: 'templates',
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		defaultValue: {
			...template,
			type: template?.type ?? type,
			channel: template?.channel ?? getCommunicationChannel(slug),
			eventId: template?.eventId ?? event.id,
			relativeness: template?.relativeness ?? Relativeness.NOW,
			sendAt: template?.sendAt ? template.sendAt.toISOString() : undefined,
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	return (
		<div className="w-full">
			{template?.id || templates.length === 0 || skippedTemplateSelection ? (
				<Form {...getFormProps(form)} method="POST">
					<div className="flex flex-col gap-6">
						<EmailTemplateFieldset
							fields={fields}
							type={type}
							templateId={template?.id}
							event={event}
							emailAccounts={emailAccounts}
							defaultEmailAccountId={defaultEmailAccountId}
						/>
					</div>
				</Form>
			) : (
				<TemplateSelectionForm
					type={type}
					channel={getCommunicationChannel(slug)}
					eventId={event.id}
				/>
			)}
		</div>
	)
}
