import {logger, task} from '@trigger.dev/sdk/v3'
import {deleteFromCloudflare} from '~/utils/providers/cloudflare.server'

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
