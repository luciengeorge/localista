import {
	getCommunicationChannel,
	type loader as templateLoader,
	type action as templatesAction,
} from '@/routes/events+/$id+/communication+/$slug'
import {TemplateFormSchema} from '@/utils/events/campaigns/templates/schemas'
import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Relativeness, TemplateType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useActionData, useLoaderData} from 'react-router'
import {EmailTemplateFieldset} from './email-template-fieldset'
import {Form} from './forms'
import {TemplateSelectionForm} from './template_selection_form'

export function EmailTemplate({type}: {type: TemplateType}) {
	const {
		event,
		emailAccounts,
		template,
		slug,
		templates,
		skippedTemplateSelection,
		defaultEmailAccountId,
		context,
	} = useLoaderData<typeof templateLoader>()

	const actionData = useActionData<typeof templatesAction>()
	const [form, fields] = useForm({
		id: `template-form-${template?.id ?? type}`,
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		defaultValue: {
			...template,
			emailAccountId: template?.emailAccountId ?? defaultEmailAccountId,
			type: template?.type ?? type,
			channel: template?.channel ?? getCommunicationChannel(slug),
			eventId: template?.eventId ?? event.id,
			relativeness: template?.relativeness ?? Relativeness.NOW,
			sendAt: template?.sendAt ? template.sendAt.toISOString() : undefined,
			subject: template?.subject ?? '',
			previewText: template?.previewText ?? '',
			body: template?.body || '',
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
			guestIds: (template?.guestIds ?? []).map(id => ({id})),
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})

	const label = fields.type.initialValue
		? fields.type.initialValue === TemplateType.BLAST
			? 'Blast your guests'
			: capitalCase(`${fields.type.initialValue} email`)
		: 'Email'

	return (
		<div className="relative flex h-full w-full flex-col">
			<span className="mb-4 text-xl font-semibold">
				{!template ? 'Use ' : ''}
				{label}
			</span>
			<div className="flex h-px flex-grow flex-col">
				{template?.id || templates.length === 0 || skippedTemplateSelection ? (
					<Form {...getFormProps(form)} method="POST" className="h-full">
						<div className="flex h-full w-full flex-col gap-6">
							<EmailTemplateFieldset
								fields={fields}
								form={form}
								type={type}
								context={context}
								templateId={template?.id}
								event={event}
								emailAccounts={emailAccounts}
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
		</div>
	)
}
