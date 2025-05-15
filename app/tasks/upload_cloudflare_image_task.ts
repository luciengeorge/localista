import {prisma} from '@/utils/data/db.server'
import {imageValid} from '@/utils/media/media.ts'
import {
	deleteFromCloudflare,
	uploadFromUrlToCloudflare,
} from '@/utils/providers/cloudflare.server'
import {logger, task} from '@trigger.dev/sdk/v3'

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

		// First, get the existing image with cloudflareId
		const existingImage = await prisma.contactImage.findUnique({
			where: {contactId},
			select: {id: true, cloudflareId: true},
		})

		// Upload the new image
		const {data} = await uploadFromUrlToCloudflare(photoUrl, batchToken)
		if (data && (!data.success || !data?.result)) {
			const errors = data.errors
			logger.error('Failed to upload image to Cloudflare', {errors})
			return
		}

		const imageData = data?.result
		if (!imageData) {
			logger.error('No image data returned from Cloudflare')
			return
		}

		// Store the cloudflareId of the old image for deletion after successful update
		const oldCloudflareId = existingImage?.cloudflareId

		// Update the contact with the new image
		await prisma.contact.update({
			where: {id: contactId},
			data: {
				image: {
					...(existingImage?.id ? {delete: {id: existingImage.id}} : {}),
					create: {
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
					},
				},
			},
		})

		// After successful database update, delete the old image from Cloudflare
		if (oldCloudflareId) {
			logger.info('Deleting old image from Cloudflare', {
				oldCloudflareId,
				newCloudflareId: imageData.id,
			})

			try {
				// Use deleteFromCloudflare directly to ensure synchronous deletion
				await deleteFromCloudflare(oldCloudflareId)
				logger.info('Successfully deleted old image from Cloudflare', {
					cloudflareId: oldCloudflareId,
				})
			} catch (error) {
				logger.error('Failed to delete old image from Cloudflare', {
					error,
					cloudflareId: oldCloudflareId,
				})
			}
		}
	},
})
