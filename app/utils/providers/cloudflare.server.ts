import {logger} from '@sentry/core'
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
		.nullable()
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

export async function uploadToCloudflare(body: FormData, batchToken?: string) {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
	const url = batchToken
		? `https://batch.imagedelivery.net/images/v1`
		: `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1`
	const response = await fetch(url, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${batchToken || process.env.CLOUDFLARE_API_TOKEN}`,
		},
		body,
	})
	const uploadLog = ['Cloudflare upload response', JSON.stringify(response)]
	logger.info(...uploadLog)
	console.log(...uploadLog)
	const data = await response.json()
	return CloudflareResponseSchema.safeParse(data)
}

export async function uploadFromUrlToCloudflare(
	url: string,
	batchToken?: string,
) {
	const body = new FormData()
	body.append('url', url)
	return uploadToCloudflare(body, batchToken)
}

export async function deleteFromCloudflare(
	cloudflareImageId: string,
	batchToken?: string,
) {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
	const url = batchToken
		? `https://batch.imagedelivery.net/images/v1/${cloudflareImageId}`
		: `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${cloudflareImageId}`
	const response = await fetch(url, {
		method: 'DELETE',
		headers: {
			Authorization: `Bearer ${batchToken || process.env.CLOUDFLARE_API_TOKEN}`,
		},
	})
	const data = await response.json()
	return CloudflareResponseSchema.safeParse(data)
}

export async function getBatchToken() {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/batch_token`,
		{
			headers: {
				Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
			},
		},
	)
	const data = await response.json()
	return CloudflareBatchTokenSchema.safeParse(data)
}
