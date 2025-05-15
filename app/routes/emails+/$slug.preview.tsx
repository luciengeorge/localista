import {prisma} from '@/utils/data/db.server'
import {getIframeHtml} from '@/utils/emails/helpers.server'
import {
	OnboardingTypeSchema,
	RsvpSchema,
	SlugSchema,
} from '@/utils/emails/schemas'
import {invariantResponse} from '@epic-web/invariant'
import {createId} from '@paralleldrive/cuid2'
import {capitalCase} from 'change-case'
import * as QrCode from 'qrcode'
import {Rsvp} from '~/prisma/client'
import {type Route} from './+types/$slug.preview'

export async function loader({request, params}: Route.LoaderArgs) {
	if (process.env.NODE_ENV === 'production') {
		throw new Response('Not Found', {status: 404})
	}
	const slug = params.slug
	invariantResponse(slug, 'Slug is required', {status: 404})

	const slugResult = SlugSchema.parse(slug)
	const event = await prisma.event.findFirst({
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			timezone: true,
			client: {select: {slug: true, id: true}},
			externalLandingPageUrl: true,
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
		},
	})
	if (!event) {
		throw new Error('Event not found')
	}

	const url = new URL(request.url)
	const type =
		url.searchParams.get('type') ?? OnboardingTypeSchema.Values.signup
	const rsvp = url.searchParams.get('rsvp') || Rsvp.YES
	const typeResult = OnboardingTypeSchema.safeParse(type)
	invariantResponse(typeResult.success, 'Type is invalid', {status: 400})
	const qrcode = await QrCode.toDataURL(createId())
	const iframeHtml = await getIframeHtml({
		slug: slugResult,
		type: typeResult.data,
		event,
		rsvp: RsvpSchema.parse(rsvp),
		qrcode,
	})

	return {
		slug,
		iframeHtml,
	}
}

export default function PreviewEmail({loaderData}: Route.ComponentProps) {
	const {iframeHtml, slug} = loaderData

	return (
		<div className="space-y-4 container flex flex-col grow">
			<h1>Email Preview for: {capitalCase(slug)}</h1>
			<iframe
				title="Email Preview"
				srcDoc={iframeHtml}
				className="grow w-full border rounded-lg overflow-y-auto"
			/>
		</div>
	)
}
