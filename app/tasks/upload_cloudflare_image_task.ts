import {logger, task} from '@trigger.dev/sdk/v3'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare/helpers'
import {prisma} from '~/utils/db.server'
import {imageValid} from '~/utils/image.server'
import {deleteCloudflareImageTask} from './delete_cloudflare_image_task'

export const uploadCloudflareImageTask = task({
	id: 'upload-cloudflare-image',
	run: async ({
		contactId,
		photoUrl,
		batchToken,
	}: {
		contactId: string
		photoUrl?: string
		batchToken?: string
	}) => {
		if (process.env.NODE_ENV !== 'production') {
			logger.info(
				'Skipping uploadCloudflareImageTask in non-production environment',
			)
			return
		}

		if (!photoUrl) {
			logger.warn('No photoUrl provided to uploadCloudflareImageTask')
			return
		}

		const isImageValid = await imageValid(photoUrl)
		if (!isImageValid) {
			logger.error('Image is not valid', {photoUrl})
			return
		}

		const {data} = await uploadFromUrlToCloudflare(
			process.env.CLOUDFLARE_ACCOUNT_ID,
			photoUrl,
			batchToken,
		)
		if (data && (!data.success || !data?.result)) {
			const errors = data.errors
			logger.error('Failed to upload image to Cloudflare', {errors})
			return
		}

		const imageToDelete = await prisma.contactImage.findUnique({
			where: {contactId},
			select: {id: true},
		})
		await deleteCloudflareImageTask.triggerAndWait({
			cloudflareImageId: imageToDelete?.id,
		})

		const imageData = data?.result
		await prisma.contact.update({
			where: {id: contactId},
			data: {
				image: {
					...(imageToDelete?.id ? {delete: {id: imageToDelete.id}} : {}),
					create: imageData
						? {
								filename: imageData.filename,
								cloudflareId: imageData.id,
								uploadedAt: imageData.uploaded
									? new Date(imageData.uploaded)
									: new Date(),
								requiredSignedURLs: imageData.requireSignedURLs ?? false,
								variants: {
									create:
										imageData?.variants.map(variant => ({
											url: variant,
										})) ?? [],
								},
							}
						: undefined,
				},
			},
		})
	},
})
