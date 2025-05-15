import {deleteFromCloudflare} from '@/utils/providers/cloudflare.server'
import {logger, task} from '@trigger.dev/sdk/v3'

export const deleteCloudflareImageTask = task({
	id: 'delete-cloudflare-image',
	run: async ({cloudflareImageId}: {cloudflareImageId?: string}) => {
		if (!cloudflareImageId) {
			logger.warn('No cloudflareImageId provided to deleteCloudflareImageTask')
			return
		}

		await deleteFromCloudflare(cloudflareImageId)
	},
})
