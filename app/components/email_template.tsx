import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Relativeness, type TemplateType} from '@prisma/client'
import {useActionData, useLoaderData} from '@remix-run/react'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {
	getCommunicationChannel,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id+/communication+/$slug'
import {DATE_FORMAT} from '~/routes/events+/__event_form'
import {TemplateFormSchema} from '~/utils/events/campaigns/templates/schemas'
import {EmailTemplateFieldset} from './email_template_fieldset'
import {Form} from './forms'
import {TemplateSelectionForm} from './template_selection_form'

export function EmailTemplate({type}: {type: TemplateType}) {
	const {template, event, slug, templates, skippedTemplateSelection} =
		useLoaderData<typeof templateLoader>()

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
			sendAt: template?.sendAt
				? format(toZonedTime(template.sendAt, event.timezone), DATE_FORMAT)
				: undefined,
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
