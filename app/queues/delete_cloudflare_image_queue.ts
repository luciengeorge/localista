import {Queue} from 'quirrel/vercel'
import {deleteFromCloudflare} from '~/utils/cloudflare.server'

export default Queue(
	'/queues/delete_cloudflare_image',
	async ({cloudflareImageId}: {cloudflareImageId?: string}) => {
		if (!cloudflareImageId) {
			return
		}

		await deleteFromCloudflare(cloudflareImageId)
	},
)
