import {z} from 'zod'

export const SessionMetadataSchema = z.object({
	eventId: z.string().optional(),
})

export const SubscriptionFormSchema = z.object({
	priceId: z.string(),
})

export const StripeSubscriptionStatusSchema = z.enum([
	'incomplete',
	'incomplete_expired',
	'trialing',
	'active',
	'past_due',
	'canceled',
	'unpaid',
	'paused',
])

export const StripeCheckoutSessionModeSchema = z.enum([
	'setup',
	'subscription',
	'payment',
])

export const StripeCheckoutSessionStatusSchema = z.enum([
	'open',
	'complete',
	'expired',
])

export const StripePaymentIntentStatusSchema = z.enum([
	'canceled',
	'processing',
	'requires_action',
	'requires_capture',
	'requires_confirmation',
	'requires_payment_method',
	'succeeded',
])

export const StripePaymentSessionMetadataSchema = z.object({
	eventId: z.string(),
	guestId: z.string(),
	contactId: z.string(),
})

export const StripePaymentIntentMetadataSchema = z.object({
	paymentId: z.string(),
})

export const StripeAccountMetadataSchema = z.object({
	clientId: z.string(),
})
