import {z} from 'zod'
import {Rsvp} from '~/prisma/client'

export const SlugSchema = z.enum([
	'forgot_password',
	'verification',
	'rsvp',
	'event_cancelled',
])

export const OnboardingTypeSchema = z.enum(['onboarding', 'signup'])
export const RsvpSchema = z.nativeEnum(Rsvp)
