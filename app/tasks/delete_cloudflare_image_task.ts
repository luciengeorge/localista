import {logger, task} from '@trigger.dev/sdk/v3'
import {deleteFromCloudflare} from '~/utils/cloudflare/helpers'

export const deleteCloudflareImageTask = task({
	id: 'delete-cloudflare-image',
	run: async ({cloudflareImageId}: {cloudflareImageId?: string}) => {
		if (!cloudflareImageId) {
			logger.warn('No cloudflareImageId provided to deleteCloudflareImageTask')
			return
		}

		await deleteFromCloudflare(
			process.env.CLOUDFLARE_ACCOUNT_ID,
			cloudflareImageId,
		)
	},
})
