import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useFetcher} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type z} from 'zod'
import {useHydrated} from '~/hooks/use_hydrated'
import {
	getDefaultTemplatesValue,
	type LoaderReturnType,
	type SlugSchema,
	TemplateFormSchema,
	type action as templatesAction,
} from '~/routes/events+/$id_+/templates+/$slug'
import {useIsPending} from '~/utils/misc'
import {EmailTemplateFieldset} from './email_template_fieldset'
import {Spinner} from './spinner'
import {Button} from './ui/button'

export function EmailTemplates({
	templates,
	slug,
	eventId,
	userId,
}: {
	templates: LoaderReturnType['data']['templates']
	slug: z.infer<typeof SlugSchema>
	eventId: string
	userId: string
}) {
	const fetcher = useFetcher<typeof templatesAction>()
	const defaultTemplates = getDefaultTemplatesValue(templates, slug, eventId)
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
							<EmailTemplateFieldset
								config={template}
								index={index}
								key={template.key}
								userId={userId}
								eventId={eventId}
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
			</div>
			<div className="lg:hidden flex items-center justify-center w-full h-full">
				<h3 className="text-gray-500 text-center">
					The editor is not available on mobile devices. Please use a desktop
					browser to edit your templates.
				</h3>
			</div>
		</>
	)
}
