import {schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {extractEnrichmentFromTextWithOpenai} from '~/utils/ai-sdk/openai.server'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {
	request as extractEnrichementPreReqsFromText,
	type JsonSchema,
} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {
	findExistingContact,
	upsertContact,
} from '~/utils/contacts/contacts.server'
import {prisma} from '~/utils/data/db.server'
import {isEnoughData} from '~/utils/enrichment/helpers.server'
import {enrich} from '~/utils/enrichment/pipeline.server'
import {imageValid} from '~/utils/media/media'
import {uploadFromUrlToCloudflare} from '~/utils/providers/cloudflare.server'
import {deleteCloudflareImageTask} from './delete_cloudflare_image_task'

export const enrichTask = schemaTask({
	id: 'enrich-task',
	schema: z.object({
		text: z.string(),
		clientId: z.string(),
		userId: z.string(),
		eventId: z.string(),
	}),
	run: async input => {
		const {text, clientId, userId, eventId} = input
		let enrichmentData: z.infer<typeof JsonSchema> | null = null
		try {
			enrichmentData = await extractEnrichementPreReqsFromText(text)
		} catch (error) {
			sendAppsignalError(error)
			try {
				enrichmentData = await extractEnrichmentFromTextWithOpenai(text)
			} catch (error) {
				sendAppsignalError(error)
			}
		}
		const enoughData = isEnoughData(enrichmentData)
		if (!enoughData || !enrichmentData) {
			return {
				status: 'error',
				message: 'Not enough data',
				result: {
					firstName: enrichmentData?.firstName,
					lastName: enrichmentData?.lastName,
					companyName: enrichmentData?.companyName,
				},
			} as const
		}

		const enrichedData = await enrich(enrichmentData)

		if (!enrichedData?.firstName && !enrichedData?.lastName) {
			return {
				status: 'error',
				message: 'No information was found to create a contact',
				result: {
					firstName: enrichedData?.firstName || enrichmentData?.firstName,
					lastName: enrichedData?.lastName || enrichmentData?.lastName,
					companyName: enrichedData?.companyName || enrichmentData?.companyName,
				},
			} as const
		}

		const existingContact = await findExistingContact({
			clientId,
			email: enrichedData?.primaryEmail,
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

		await prisma.$transaction(async tx => {
			const contact = await upsertContact({
				tx,
				clientId,
				contactId: existingContactId ?? '__new_contact__',
				email: enrichedData?.primaryEmail,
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

			await tx.guest.upsert({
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
		})

		return {
			status: 'success',
			result: enrichedData,
		} as const
	},
})
