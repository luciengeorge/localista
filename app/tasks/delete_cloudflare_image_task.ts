import {task} from '@trigger.dev/sdk/v3'

export const deleteCloudflareImageTask = task({
	id: 'delete-cloudflare-image',
	run: async ({
		accountId,
		cloudflareImageId,
		apiToken,
	}: {
		accountId: string
		cloudflareImageId?: string
		apiToken: string
	}) => {
		await fetch(
			`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${cloudflareImageId}`,
			{
				method: 'DELETE',
				headers: {
					Authorization: `Bearer ${apiToken}`,
				},
			},
		)
	},
})
