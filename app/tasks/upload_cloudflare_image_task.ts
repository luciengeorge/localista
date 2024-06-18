import {logger, task} from '@trigger.dev/sdk/v3'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare.server'

export const uploadCloudflareImageTask = task({
	id: 'upload-cloudflare-image',
	run: async ({
		photoUrl,
		contactId,
	}: {
		photoUrl?: string
		contactId: string
	}) => {
		if (!photoUrl) {
			logger.warn('No photoUrl provided to uploadCloudflareImageTask')
			return
		}

		await uploadFromUrlToCloudflare(photoUrl)
	},
})
