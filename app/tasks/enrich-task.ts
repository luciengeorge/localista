import {schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {prisma} from '~/utils/data/db.server'
import {isEnoughData} from '~/utils/enrichment/helpers.server'
import {enrich} from '~/utils/enrichment/pipeline.server'
import {imageValid} from '~/utils/media/media'
import {uploadFromUrlToCloudflare} from '~/utils/providers/cloudflare.server'
import {deleteCloudflareImageTask} from './delete_cloudflare_image_task'

export const enrichTask = schemaTask({
	id: 'enrich-task',
	schema: z.object({
		fields: z.object({
			firstName: z.string().optional(),
			lastName: z.string().optional(),
			companyName: z.string().optional(),
			email: z.string().optional(),
		}),
		clientId: z.string(),
		userId: z.string(),
		eventId: z.string(),
	}),
	run: async input => {
		const {fields, clientId, userId, eventId} = input

		const enoughData = isEnoughData(fields)
		if (!enoughData || !fields) {
			return {
				status: 'error',
				message: 'Not enough data',
				result: {
					firstName: fields?.firstName,
					lastName: fields?.lastName,
					companyName: fields?.companyName,
				},
			} as const
		}

		const enrichedData = await enrich(fields)

		if (!enrichedData?.primaryEmail) {
			return {
				status: 'error',
				message: 'No email found',
				result: {
					firstName: enrichedData?.firstName || fields?.firstName,
					lastName: enrichedData?.lastName || fields?.lastName,
					companyName: enrichedData?.companyName || fields?.companyName,
				},
			} as const
		}

		const existingContact = await prisma.contact.findUnique({
			where: {clientId_email: {clientId, email: enrichedData?.primaryEmail}},
			select: {id: true, image: {select: {id: true, cloudflareId: true}}},
		})
		const existingContactId = existingContact?.id
		const existingContactImage = existingContact?.image

		if (existingContactImage) {
			await deleteCloudflareImageTask.trigger({
				cloudflareImageId: existingContactImage.cloudflareId,
			})
		}

		let prismaImageData = undefined
		if (enrichedData?.photoUrl && (await imageValid(enrichedData.photoUrl))) {
			const result = await uploadFromUrlToCloudflare(enrichedData.photoUrl)

			if (result.success && result.data.result) {
				const {id, uploaded, variants, filename, requireSignedURLs} =
					result.data.result
				prismaImageData = {
					filename,
					cloudflareId: id,
					uploadedAt: uploaded ? new Date(uploaded) : new Date(),
					requiredSignedURLs: requireSignedURLs ?? false,
					variants: {
						create: variants?.map(variant => ({url: variant})) ?? [],
					},
				}
			}
		}

		const contact = await prisma.contact.upsert({
			where: {id: existingContactId ?? '_new_contact_'},
			create: {
				clientId,
				firstName: enrichedData?.firstName || '',
				lastName: enrichedData?.lastName || '',
				email: enrichedData?.primaryEmail,
				companyName: enrichedData?.companyName,
				companyPosition: enrichedData?.role,
				image: {
					create: prismaImageData,
				},
				ownerId: userId,
			},
			update: {
				firstName: enrichedData?.firstName,
				lastName: enrichedData?.lastName,
				email: enrichedData?.primaryEmail,
				companyName: enrichedData?.companyName,
				companyPosition: enrichedData?.role,
				image: {
					...(existingContactImage?.id
						? {delete: {id: existingContactImage.id}}
						: {}),
					create: prismaImageData,
				},
			},
			select: {id: true},
		})

		await prisma.guest.upsert({
			where: {eventId_contactId: {eventId, contactId: contact.id}},
			create: {
				eventId,
				contactId: contact.id,
				capturedAt: new Date(),
				capturedById: userId,
			},
			update: {},
			select: {id: true},
		})

		return {
			status: 'success',
			result: enrichedData,
		} as const
	},
})
