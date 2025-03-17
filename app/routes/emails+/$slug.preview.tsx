import {invariantResponse} from '@epic-web/invariant'
import {createId} from '@paralleldrive/cuid2'
import {Rsvp} from '@prisma/client'
import {render} from '@react-email/render'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {data, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import * as QrCode from 'qrcode'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {EventCancelledEmail} from '~/components/emails/event_cancelled_email'
import {ForgotPasswordEmail} from '~/components/emails/forgot_password_email'
import {RsvpEmail} from '~/components/emails/rsvp_email'
import {VerificationEmail} from '~/components/emails/verification_email'
import {prisma} from '~/utils/data/db.server'

const SlugSchema = z.enum([
	'forgot_password',
	'verification',
	'rsvp',
	'event_cancelled',
])
export const OnboardingTypeSchema = z.enum(['onboarding', 'signup'])
export const RsvpSchema = z.nativeEnum(Rsvp)

export async function loader({request, params}: LoaderFunctionArgs) {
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

	return data({
		slug: slugResult,
		event,
		type: typeResult.data,
		qrcode,
		rsvp: RsvpSchema.parse(rsvp),
	})
}

export default function PreviewEmail() {
	const {slug, event, type, qrcode, rsvp} = useLoaderData<typeof loader>()
	const iframeHtml = match(slug)
		.with(SlugSchema.Values.forgot_password, () =>
			render(
				<ForgotPasswordEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
				/>,
			),
		)
		.with(SlugSchema.Values.verification, () =>
			render(
				<VerificationEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
					type={type}
				/>,
			),
		)
		.with(SlugSchema.Values.rsvp, () =>
			render(<RsvpEmail rsvp={rsvp} event={event} qrCodeUrl={qrcode} />),
		)
		.with(SlugSchema.Values.event_cancelled, () =>
			render(<EventCancelledEmail event={event} />),
		)
		.exhaustive()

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
