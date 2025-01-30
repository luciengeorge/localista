import {z} from 'zod'

export const GuestPlusOneSchema = z.object({
	intent: z.enum(['increment', 'decrement']),
	plusOnes: z.number(),
})

export const ReviewGuestSchema = z.object({
	reviewStatus: z.enum(['approved', 'rejected']),
})
