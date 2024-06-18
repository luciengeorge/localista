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
		.nullable(),
	errors: z
		.array(
			z.object({
				code: z.number(),
				message: z.string(),
			}),
		)
		.nullable(),
	messages: z.array(z.unknown()).nullable(),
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

export async function uploadFromUrlToCloudflare(url: string) {
	const body = new FormData()
	body.append('url', url)
	return uploadToCloudflare(body)
}

export async function deleteFromCloudflare(cloudflareImageId: string) {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${cloudflareImageId}`,
		{
			method: 'DELETE',
			headers: {
				Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
			},
		},
	)
	const data = await response.json()
	return CloudflareResponseSchema.safeParse(data)
}
