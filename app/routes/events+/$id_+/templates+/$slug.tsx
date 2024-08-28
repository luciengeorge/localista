import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {Channel, type Template, TemplateType} from '@prisma/client'
import {
	unstable_data as data,
	unstable_defineAction as defineAction,
	unstable_defineLoader as defineLoader,
	json,
} from '@remix-run/node'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Spinner} from '~/components/spinner'
import {TemplateFieldset} from '~/components/template_fieldset'
import {Button} from '~/components/ui/button'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'
import {createToastHeaders} from '~/utils/toast.server'

const SlugSchema = z.enum([
	'instagram',
	'email',
	'whatsapp',
	'linkedin',
	'telegram',
	'twitter',
])

export const handle = {
	breadcrumb: ({slug}: {slug: string}) => <span>{slug}</span>,
}

export const TemplateSchema = z.object({
	id: z.string().optional(),
	type: z.nativeEnum(TemplateType),
	body: z.string().optional(),
	channel: z.nativeEnum(Channel),
	eventId: z.string(),
})

const TemplateFormSchema = z.object({
	templates: z.array(TemplateSchema).length(2),
})

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

function getDefaultTemplatesValue(
	templates: LoaderReturnType['data']['templates'],
	slug: z.infer<typeof SlugSchema>,
	eventId: string,
) {
	if (templates.length === 2) return templates
	if (templates.length === 1) {
		const existingTemplate = templates[0]
		const newTemplate = {
			id: undefined,
			type:
				existingTemplate.type === TemplateType.INVITATION
					? TemplateType.FOLLOW_UP
					: TemplateType.INVITATION,
			body: '',
			channel: getCommunicationChannel(slug),
			eventId,
		}
		return existingTemplate.type === TemplateType.INVITATION
			? [existingTemplate, newTemplate]
			: [newTemplate, existingTemplate]
	}

	return [
		{
			id: undefined,
			type: TemplateType.INVITATION,
			body: '',
			channel: getCommunicationChannel(slug),
			eventId,
		},
		{
			id: undefined,
			type: TemplateType.FOLLOW_UP,
			body: '',
			channel: getCommunicationChannel(slug),
			eventId,
		},
	]
}

function getCommunicationChannel(slug: z.infer<typeof SlugSchema>): Channel {
	switch (slug) {
		case SlugSchema.Enum.instagram:
			return Channel.INSTAGRAM
		case SlugSchema.Enum.email:
			return Channel.EMAIL
		case SlugSchema.Enum.whatsapp:
			return Channel.WHATSAPP
		case SlugSchema.Enum.linkedin:
			return Channel.LINKEDIN
		case SlugSchema.Enum.telegram:
			return Channel.TELEGRAM
		case SlugSchema.Enum.twitter:
			return Channel.TWITTER
		default:
			invariantResponse(false, 'Invalid slug', {status: 400})
	}
}

export const loader = defineLoader(async ({request, params}) => {
	await requireUser(request)

	const slug = params.slug
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	invariantResponse(slug, 'Slug is required', {status: 400})

	const result = SlugSchema.safeParse(slug)
	invariantResponse(result.success, 'Invalid slug', {status: 400})

	const templates = await prisma.template.findMany({
		where: {
			channel: getCommunicationChannel(result.data),
			eventId,
		},
		select: {
			id: true,
			type: true,
			body: true,
			channel: true,
			eventId: true,
		},
	})

	return data({slug: result.data, templates, eventId})
})

export const action = defineAction(async ({request}) => {
	await requireUser(request)
	const formData = await validatePostRequest(request)

	const submission = await parseWithZod(formData, {
		schema: TemplateFormSchema.transform((data, _ctx) => {
			return {
				templates: data.templates
					.map(template => ({
						...template,
						body: template.body?.trim(),
					}))
					.filter(template => template.body) as Array<
					Pick<Template, 'id' | 'body' | 'channel' | 'type' | 'eventId'>
				>,
			}
		}),
	})

	if (submission.status !== 'success') {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			},
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to save templates',
				}),
			},
		)
	}

	const {templates} = submission.value

	try {
		await Promise.all(
			templates.map(async template => {
				return await prisma.template.upsert({
					where: {id: template.id || '__new_template__'},
					create: template,
					update: template,
				})
			}),
		)
	} catch {
		return json(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to save templates',
				}),
			},
		)
	}

	return json({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Templates saved',
			description: 'Your templates have been saved successfully',
		}),
	})
})

export default function Template() {
	const {templates, slug, eventId} = useLoaderData<typeof loader>()
	const defaultTemplates = getDefaultTemplatesValue(templates, slug, eventId)
	const fetcher = useFetcher<typeof action>()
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
		<fetcher.Form {...getFormProps(form)} method="POST">
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<div className="flex flex-col gap-6">
				{templateFieldlist.map((template, index) => (
					<TemplateFieldset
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
