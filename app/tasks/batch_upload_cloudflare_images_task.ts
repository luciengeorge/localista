import {task} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {getBatchToken} from '~/utils/cloudflare.server'
import {chunk} from '~/utils/misc'
import {uploadCloudflareImageTask} from './upload_cloudflare_image_task'

export const ImageToUploadSchema = z.object({
	contactId: z.string(),
	photoUrl: z.string().optional(),
})
const ImagesToUploadSchema = z.array(ImageToUploadSchema)
const CHUNK_SIZE = 50

export const batchUploadCloudflareImagesTask = task({
	id: 'batch-upload-cloudflare-images',
	run: async ({
		imagesToUpload,
	}: {
		imagesToUpload: z.infer<typeof ImagesToUploadSchema>
	}) => {
		// if (process.env.NODE_ENV !== 'production') return
		const chunks = chunk<z.infer<typeof ImageToUploadSchema>>(
			imagesToUpload,
			CHUNK_SIZE,
		)
		const images = chunks[0]
		// for (const images of chunks) {
		const batchTokenResult = await getBatchToken()
		if (!batchTokenResult.success) {
			console.error('Failed to get batch token')
			return
		}

		const batchToken = batchTokenResult.data.result?.token
		if (!batchToken) {
			console.error('No batch token')
			return
		}

		console.log(images)
		await uploadCloudflareImageTask.batchTriggerAndWait(
			images.map(image => ({
				payload: {
					contactId: image.contactId,
					photoUrl: image.photoUrl,
					batchToken,
				},
			})),
		)
		// }
	},
})
