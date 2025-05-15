import {EventCancelledEmail} from '@/components/emails/event_cancelled_email'
import {ForgotPasswordEmail} from '@/components/emails/forgot_password_email'
import {RsvpEmail} from '@/components/emails/rsvp_email'
import {VerificationEmail} from '@/components/emails/verification_email'
import {render} from '@react-email/render'
import type {z} from 'zod'
import {
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
	type Rsvp,
} from '~/prisma/client'
import {SlugSchema, type OnboardingTypeSchema} from './schemas'
export async function getIframeHtml({
	slug,
	type,
	event,
	rsvp,
	qrcode,
}: {
	slug: z.infer<typeof SlugSchema>
	type: z.infer<typeof OnboardingTypeSchema>
	event: Pick<
		Event,
		| 'id'
		| 'title'
		| 'startDate'
		| 'endDate'
		| 'timezone'
		| 'externalLandingPageUrl'
	> & {
		client: Pick<Client, 'slug' | 'id'>
		image:
			| (Pick<EventImage, 'id'> & {
					variants: Pick<EventImageVariant, 'url'>[]
			  })
			| null
	}
	rsvp: Rsvp
	qrcode: string
}) {
	switch (slug) {
		case SlugSchema.Values.forgot_password:
			return render(
				<ForgotPasswordEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
				/>,
			)
		case SlugSchema.Values.verification:
			return render(
				<VerificationEmail
					verificationCode="123456"
					onboardingUrl="http://localhost:3000/onboarding"
					type={type}
				/>,
			)
		case SlugSchema.Values.rsvp:
			return render(<RsvpEmail rsvp={rsvp} event={event} qrCodeUrl={qrcode} />)
		case SlugSchema.Values.event_cancelled:
			return render(<EventCancelledEmail event={event} />)
	}
}
