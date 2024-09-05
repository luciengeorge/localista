import {Queue} from 'quirrel/vercel'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare.server'
import {prisma} from '~/utils/db.server'
import {imageValid} from '~/utils/image.server'
import deleteCloudflareImageQueue from './delete_cloudflare_image_queue'

export default Queue(
	'/queues/upload-cloudflare-image',
	async ({
		contactId,
		photoUrl,
		batchToken,
	}: {
		contactId: string
		photoUrl?: string
		batchToken?: string
	}) => {
		if (process.env.NODE_ENV !== 'production') return

		if (!photoUrl) {
			return
		}

		const isImageValid = await imageValid(photoUrl)
		if (!isImageValid) {
			return
		}

		const {data} = await uploadFromUrlToCloudflare(photoUrl, batchToken)
		if (data && (!data.success || !data?.result)) {
			return
		}

		const imageToDelete = await prisma.contactImage.findUnique({
			where: {contactId},
			select: {id: true},
		})
		await deleteCloudflareImageQueue.enqueue({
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
)
