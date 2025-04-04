import {z} from 'zod'

export const ResponseDataSchema = z.object({
	firstName: z.string().optional(),
	lastName: z.string().optional(),
	companyName: z.string().optional(),
	companyPosition: z.string().optional(),
	email: z.string().optional(),
	phoneNumber: z.string().optional(),
})
