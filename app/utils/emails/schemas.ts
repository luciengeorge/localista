import {Rsvp} from '@prisma/client'
import {z} from 'zod'

export const SlugSchema = z.enum([
	'forgot_password',
	'verification',
	'rsvp',
	'event_cancelled',
])

export const OnboardingTypeSchema = z.enum(['onboarding', 'signup'])
export const RsvpSchema = z.nativeEnum(Rsvp)
