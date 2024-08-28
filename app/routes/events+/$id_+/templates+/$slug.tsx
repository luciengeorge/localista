import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeftIcon} from '@heroicons/react/24/outline'
import {Channel, TemplateType} from '@prisma/client'
import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {Form, useLoaderData} from '@remix-run/react'
import {format} from 'date-fns'
import {z} from 'zod'
import instagramAvatarAssetUrl from '~/assets/images/avatar-instagram.webp'
import coverImageAssetUrl from '~/assets/images/cover.png'
import {Phone} from '~/components/phone'
import {TemplateFieldset} from '~/components/template_fieldset'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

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
	body: z.string(),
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

export default function Template() {
	const {templates, slug, eventId} = useLoaderData<typeof loader>()
	const defaultTemplates = getDefaultTemplatesValue(templates, slug, eventId)
	const [form, fields] = useForm({
		id: 'templates',
		constraint: getZodConstraint(TemplateFormSchema),
		defaultValue: {
			templates: defaultTemplates,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: TemplateFormSchema})
		},
	})
	const templateFieldlist = fields.templates.getFieldList()
	const now = new Date()
	const formattedTime = format(now, 'H:mm')

	return (
		<div className="grid md:grid-cols-2 align-middle">
			<div>
				<Form {...getFormProps(form)} method="POST">
					{templateFieldlist.map(template => (
						<TemplateFieldset config={template} key={template.key} />
					))}
				</Form>
			</div>
			<div>
				<Phone>
					<div className="flex items-center w-full justify-between px-4 h-11 border-b border-b-[#DBDBDB]">
						<div className="flex items-center">
							<ArrowLeftIcon className="size-6 mr-3" />
							<div className="p-[6px]">
								<img
									src={instagramAvatarAssetUrl}
									alt="Instagram Avatar"
									className="size-6 shrink-0 rounded-full bg-gray-300  flex items-center justify-center"
									loading="lazy"
								/>
							</div>
							<span className="text-base text-black p-[6px]">Austin Evans</span>
						</div>
						<div></div>
					</div>
					<div className="flex flex-col gap-2 items-center justify-center my-5 w-full">
						<img
							src={instagramAvatarAssetUrl}
							alt="Instagram Avatar"
							className="size-14 shrink-0 rounded-full bg-gray-300 my-4 flex items-center justify-center"
							loading="lazy"
						/>
						<div className="grow flex flex-col items-center justify-center">
							<div className="text-base text-center">Austin Evans</div>
							<div className="text-sm text-center text-[#888]">
								@austinevans
							</div>
							<div className="text-sm text-center text-[#888]">
								236 followers • 72 posts
							</div>
							<div className="text-xs text-center text-[#888]">
								You follow each other on instagram
							</div>
						</div>
						<button
							type="button"
							className="mt-6 mb-8 text-black bg-[#EFEFEF] h-8 px-4 rounded-lg"
						>
							View Profile
						</button>
					</div>
					<div className="">
						<div className="py-4 px-5 w-full flex items-center justify-center">
							<span className="text-sm text-[#65686C]">{formattedTime}</span>
						</div>
						<div className="flex flex-col items-end pr-4 gap-1">
							<div className="rounded-[18px] w-[300px] h-1[57px] bg-gray-200">
								<img
									src={coverImageAssetUrl}
									alt="link"
									className="rounded-t-[18px]"
								/>
								<div className="p-3">
									<p className="text-black text-xs font-semibold">
										Localista | AI OminChannel Messaging for Event Marketing
									</p>
									<p className="text-[#65686C] text-xs">
										Lorem ipsum dolor sit amet consectetur adipisicing elit.
										Culpa nobis laudantium ex iusto cupiditate explicabo dolor
										voluptas, minima repellat modi vitae. Totam laborum omnis
										deserunt, temporibus a magnam deleniti accusamus?
									</p>
								</div>
							</div>
							<div className="flex items-end justify-end gap-3">
								<div className="bg-[#3797F0] py-[7px] px-3 rounded-[18px] max-w-fit">
									<span className="text-white text-[0.9375rem]">Hello</span>
								</div>
							</div>
						</div>
					</div>
				</Phone>
			</div>
		</div>
	)
}
