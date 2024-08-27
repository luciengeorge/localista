import {invariantResponse} from '@epic-web/invariant'
import {Channel} from '@prisma/client'
import {
	unstable_data as data,
	unstable_defineLoader as defineLoader,
} from '@remix-run/node'
import {z} from 'zod'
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
		},
	})

	return data({slug: result.data, templates})
})

export default function Template() {
	return null
}
