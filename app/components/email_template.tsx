import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {LaptopIcon} from '@hugeicons/react'
import {Relativeness, type TemplateType} from '@prisma/client'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {useHydrated} from '~/hooks/use_hydrated'
import {
	getCommunicationChannel,
	TemplateFormSchema,
	type loader as templateLoader,
	type action as templatesAction,
} from '~/routes/events+/$id_+/campaign+/$slug'
import {DATE_FORMAT} from '~/routes/events+/__event_form'
import {useIsPending} from '~/utils/misc'
import {EmailTemplateFieldset} from './email_template_fieldset'
import {Spinner} from './spinner'
import {TemplateSelectionForm} from './template_selection_form'
import {Button} from './ui/button'

export const templatesFetcherKey = 'templates'

export function EmailTemplate({type}: {type: TemplateType}) {
	const {template, event, slug, templates, skippedTemplateSelection} =
		useLoaderData<typeof templateLoader>()
	console.log(template)

	const fetcher = useFetcher<typeof templatesAction>({key: templatesFetcherKey})
	const [form, fields] = useForm({
		id: 'templates',
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data?.result : undefined,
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
			console.log(parseWithZod(formData, {schema: TemplateFormSchema}))
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})
	const isHydrated = useHydrated()
	const isFormPending = useIsPending()
	const isFormLoading = useSpinDelay(isFormPending)

	if (!isHydrated) {
		return (
			<div className="grow flex items-center justify-center">
				<Spinner active className="size-10 [&>path]:fill-primary" />
			</div>
		)
	}

	return (
		<>
			<div className="hidden lg:block">
				{template?.id || templates.length === 0 || skippedTemplateSelection ? (
					<fetcher.Form {...getFormProps(form)} method="POST">
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<div className="flex flex-col gap-6">
							<EmailTemplateFieldset fields={fields} />
						</div>
						<Button
							type="submit"
							disabled={isFormPending}
							className="absolute top-0 right-0 items-center justify-center gap-3"
						>
							Save <Spinner active={isFormLoading} />
						</Button>
					</fetcher.Form>
				) : (
					<TemplateSelectionForm
						type={type}
						channel={getCommunicationChannel(slug)}
						eventId={event.id}
					/>
				)}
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
