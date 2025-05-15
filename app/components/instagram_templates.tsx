import {useIsPending} from '@/hooks/use-is-pending'
import {
	getCommunicationChannel,
	type LoaderReturnType,
	type action as templatesAction,
} from '@/routes/events+/$id+/communication+/$slug'
import {
	type SlugSchema,
	TemplateFormSchema,
} from '@/utils/events/campaigns/templates/schemas'
import {DATE_FORMAT} from '@/utils/events/events'
import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type z} from 'zod'
import {type TemplateType} from '~/prisma/client'
import {InstagramTemplateFieldset} from './instagram_template_fieldset'
import {Button} from './ui/button'

export function InstagramTemplates({
	template,
	slug,
	eventId,
	type,
	timezone,
}: {
	template: LoaderReturnType['template']
	slug: z.infer<typeof SlugSchema>
	eventId: string
	type: TemplateType
	timezone: string
}) {
	const fetcher = useFetcher<typeof templatesAction>()
	const [form, fields] = useForm({
		id: 'templates',
		constraint: getZodConstraint(TemplateFormSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data?.result : undefined,
		defaultValue: {
			...template,
			channel: getCommunicationChannel(slug),
			eventId,
			type,
			sendAt: template?.sendAt
				? format(toZonedTime(template.sendAt, timezone), DATE_FORMAT)
				: undefined,
			rawBody: template?.rawBody ? JSON.stringify(template.rawBody) : undefined,
			guestIds: template?.guestIds?.map(id => ({id})) ?? [],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<fetcher.Form {...getFormProps(form)} method="POST" className="w-full">
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<div className="flex flex-col gap-6 w-ful">
				<InstagramTemplateFieldset fields={fields} />
			</div>
			<div className="flex items-center justify-end w-full">
				<Button
					type="submit"
					disabled={isPending}
					className="flex items-center justify-center gap-3 mt-4"
					loading={isLoading}
				>
					Save
				</Button>
			</div>
		</fetcher.Form>
	)
}
