import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type TemplateType} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type z} from 'zod'
import {
	getDefaultTemplatesValue,
	type LoaderReturnType,
	type SlugSchema,
	TemplateFormSchema,
	type action as templatesAction,
} from '~/routes/events+/$id_+/_setup+/templates+/$slug'
import {useIsPending} from '~/utils/misc'
import {InstagramTemplateFieldset} from './instagram_template_fieldset'
import {Spinner} from './spinner'
import {Button} from './ui/button'

export function InstagramTemplates({
	templates,
	slug,
	eventId,
	type,
	timezone,
}: {
	templates: LoaderReturnType['templates']
	slug: z.infer<typeof SlugSchema>
	eventId: string
	type: TemplateType
	timezone: string
}) {
	const defaultTemplates = getDefaultTemplatesValue({
		templates,
		slug,
		eventId,
		type,
		timezone,
	})
	const fetcher = useFetcher<typeof templatesAction>()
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
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<fetcher.Form {...getFormProps(form)} method="POST" className="w-full">
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<div className="flex flex-col gap-6 w-ful">
				{templateFieldlist.map((template, index) => (
					<InstagramTemplateFieldset
						config={template}
						index={index}
						key={template.key}
					/>
				))}
			</div>
			<div className="flex items-center justify-end w-full">
				<Button
					type="submit"
					disabled={isPending}
					className="flex items-center justify-center gap-3 mt-4"
				>
					Save <Spinner active={isLoading} />
				</Button>
			</div>
		</fetcher.Form>
	)
}
