import {z} from 'zod'

export const CloudflareResponseSchema = z.object({
	success: z.boolean(),
	result: z
		.object({
			id: z.string(),
			filename: z.string(),
			uploaded: z.string(),
			requireSignedURLs: z.boolean(),
			variants: z.array(z.string()),
		})
		.optional(),
	errors: z
		.array(
			z.object({
				code: z.number(),
				message: z.string(),
			}),
		)
		.optional(),
	messages: z.array(z.unknown()).optional(),
})

export const CloudflareBatchTokenSchema = z.object({
	result: z
		.object({
			token: z.string(),
			expiresAt: z.string(),
		})
		.optional(),
	success: z.boolean(),
	errors: z
		.array(
			z.object({
				code: z.number(),
				message: z.string(),
			}),
		)
		.optional(),
	messages: z.array(z.unknown()).optional(),
})
