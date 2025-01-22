import {z} from 'zod'

export const GuestPlusOneSchema = z.object({
	intent: z.enum(['increment', 'decrement']),
	plusOnes: z.number(),
})
