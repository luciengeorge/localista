import {invariantResponse} from '@epic-web/invariant'
import {createId} from '@paralleldrive/cuid2'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {data, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import * as QrCode from 'qrcode'
import {renderToString} from 'react-dom/server'
import {match} from 'ts-pattern'
import {z} from 'zod'
import {ForgotPasswordEmail} from '~/components/emails/forgot_password_email'
import {RsvpEmail} from '~/components/emails/rsvp_email'
import {VerificationEmail} from '~/components/emails/verification_email'
import {prisma} from '~/utils/db.server'

const SlugSchema = z.enum(['forgot_password', 'verification', 'rsvp'])
export const VerificationTypeSchema = z.enum(['onboarding', 'signup'])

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
			client: {select: {slug: true}},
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
		url.searchParams.get('type') ?? VerificationTypeSchema.Values.signup
	const typeResult = VerificationTypeSchema.safeParse(type)
	invariantResponse(typeResult.success, 'Type is invalid', {status: 400})
	const qrcode = await QrCode.toDataURL(createId())

	return data({slug: slugResult, event, type: typeResult.data, qrcode})
}

export default function PreviewEmail() {
	const {slug, event, type, qrcode} = useLoaderData<typeof loader>()
	const iframeHtml = match(slug)
		.with(SlugSchema.Values.forgot_password, () =>
			renderToString(
				<ForgotPasswordEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
				/>,
			),
		)
		.with(SlugSchema.Values.verification, () =>
			renderToString(
				<VerificationEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
					type={type}
				/>,
			),
		)
		.with(SlugSchema.Values.rsvp, () =>
			renderToString(
				<RsvpEmail rsvp={Rsvp.YES} event={event} qrCodeUrl={qrcode} />,
			),
		)
		.run()

	return (
		<div className="space-y-4 container">
			<h1>Email Preview for: {capitalCase(slug)}</h1>
			<iframe
				title="Email Preview"
				srcDoc={iframeHtml}
				style={{
					width: '100%',
					height: '700px',
					border: '1px solid #ccc',
					borderRadius: '0.5rem',
				}}
			/>
		</div>
	)
}
