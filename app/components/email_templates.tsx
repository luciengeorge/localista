import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {LaptopIcon} from '@hugeicons/react'
import {type TemplateType} from '@prisma/client'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useHydrated} from '~/hooks/use_hydrated'
import {
	getDefaultTemplatesValue,
	TemplateFormSchema,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {EmailTemplateFieldset} from './email_template_fieldset'
import {Spinner} from './spinner'

export const templatesFetcherKey = 'templates'

export function EmailTemplates({type}: {type: TemplateType}) {
	const {templates, slug, event} = useLoaderData<typeof templateLoader>()
	const eventId = event.id
	const fetcher = useFetcher<typeof templatesAction>({key: templatesFetcherKey})
	const defaultTemplates = getDefaultTemplatesValue({
		templates,
		slug,
		eventId,
		type,
		timezone: event.timezone,
	})
	const [form, fields] = useForm({
		id: 'templates',
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data?.result : undefined,
		defaultValue: {
			templates: defaultTemplates,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})
	const templateFieldlist = fields.templates.getFieldList()
	const isHydrated = useHydrated()

	if (!isHydrated) {
		return (
			<div className="grow flex items-center justify-center">
				<Spinner active className="size-10 [&>path]:fill-primary" />
			</div>
		)
	}

	return (
		<>
			<div className="[&_iframe]:rounded-lg grow [&>div]:h-full hidden lg:block">
				<fetcher.Form {...getFormProps(form)} method="POST">
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<div className="flex flex-col gap-6">
						{templateFieldlist.map((template, index) => (
							<EmailTemplateFieldset config={template} key={template.key} />
						))}
					</div>
				</fetcher.Form>
			</div>
			<div className="lg:hidden flex flex-col gap-6 items-center justify-center w-full h-full">
				<h3 className="text-gray-500 text-center">
					The editor is not available on mobile devices. Please use a desktop
					browser to edit your templates.
				</h3>
				<LaptopIcon className="size-40 text-gray-500" variant="solid" />
			</div>
		</>
	)
}
