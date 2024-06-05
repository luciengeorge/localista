import {z} from 'zod'

export const CloudflareResponseSchema = z.object({
	success: z.boolean(),
	result: z.object({
		id: z.string(),
		filename: z.string(),
		uploaded: z.string(),
		requireSignedURLs: z.boolean(),
		variants: z.array(z.string()),
	}),
	errors: z.array(
		z.object({
			code: z.number(),
			message: z.string(),
		}),
	),
	messages: z.array(z.unknown()),
})

export async function uploadToCloudflare(body: FormData) {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1`,
		{
			method: 'POST',
			headers: {
				Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
			},
			body,
		},
	)
	const data = await response.json()
	return CloudflareResponseSchema.safeParse(data)
}
