import {prisma} from '@/utils/data/db.server'
import {isEnoughData} from '@/utils/enrichment/helpers.server'
import {enrich} from '@/utils/enrichment/pipeline.server'
import {ResponseDataSchema} from '@/utils/media/ocr/schemas.server'
import {
	deleteFromCloudflare,
	uploadFromUrlToCloudflare,
} from '@/utils/providers/cloudflare.server'
import {ENRICHMENT_QUEUE} from '@/utils/providers/trigger.server'
import {logger, schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {EnrichmentStatus, Prisma} from '~/prisma/client'
import {type Return} from '~/prisma/client/runtime/library'

export type EnrichTaskResult = Extract<
	Awaited<Return<typeof enrichTask.triggerAndWait>>,
	{ok: true}
>['output']['result']

export const enrichTask = schemaTask({
	id: 'enrich-task',
	queue: {
		name: ENRICHMENT_QUEUE,
	},
	schema: z.object({
		fields: ResponseDataSchema,
		clientId: z.string(),
		userId: z.string(),
		enrichmentId: z.string(),
	}),
	run: async ({fields, clientId, userId, enrichmentId}) => {
		logger.info('Starting enrichment process', {
			clientId,
			userId,
			enrichmentId,
			inputFields: fields,
		})

		const enrichment = await prisma.enrichment.findUnique({
			where: {id: enrichmentId},
			select: {
				id: true,
				eventId: true,
			},
		})

		if (!enrichment) {
			logger.warn('Enrichment not found', {enrichmentId})
			return {
				status: 'error',
				message: 'Enrichment not found',
			} as const
		}
		const enoughData = isEnoughData(fields)
		if (!enoughData || !fields) {
			logger.warn('Not enough data for enrichment', {fields})

			return {
				status: 'error',
				message: 'Not enough data',
				result: {
					firstName: fields?.firstName,
					lastName: fields?.lastName,
					companyName: fields?.companyName,
					email: fields?.email,
					phoneNumber: fields?.phoneNumber,
				},
			} as const
		}

		// Run enrichment first to get the data
		logger.info('Running enrichment', {fields})
		const enrichedData = await enrich(fields)
		logger.info('Enrichment completed', {
			success: !!enrichedData,
			hasEmail: !!enrichedData?.emails.length,
			hasPhoto: !!enrichedData?.photoUrls.length,
		})

		const firstName = enrichedData?.firstName || fields?.firstName
		const lastName = enrichedData?.lastName || fields?.lastName
		const companyName = (enrichedData?.company?.name || fields?.companyName)
			?.toLowerCase()
			?.trim()
		const email = enrichedData?.emails?.[0]?.email || fields?.email
		const role = enrichedData?.role || fields?.companyPosition
		const linkedinUrls = enrichedData?.linkedinUrls?.values()
		const linkedinProfileUrl = linkedinUrls?.next()?.value
		const phoneNumber = enrichedData?.phoneNumbers?.[0]

		if (!firstName || !lastName || !enrichedData) {
			logger.warn('Insufficient data after enrichment', {
				firstName,
				lastName,
				hasEnrichedData: !!enrichedData,
			})

			return {
				status: 'error',
				message: 'No information was found to create a contact',
				result: {
					firstName,
					lastName,
					companyName,
					email,
					phoneNumber,
					role,
					linkedinProfileUrl,
				},
			} as const
		}

		const {contact, company, guest} = await prisma.$transaction(
			async tx => {
				const enrichment = await tx.enrichment.findUnique({
					where: {
						id: enrichmentId,
					},
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
						companyName: true,
						companyPosition: true,
						phone: true,
						eventId: true,
						linkedinProfileUrl: true,
						notes: true,
					},
				})
				const firstName =
					enrichment?.firstName || enrichedData?.firstName || fields?.firstName
				const lastName =
					enrichment?.lastName || enrichedData?.lastName || fields?.lastName
				const companyName = (
					enrichment?.companyName ||
					enrichedData?.company?.name ||
					fields?.companyName
				)
					?.toLowerCase()
					?.trim()
				const companyDomain = enrichedData?.company?.domain
					?.toLowerCase()
					?.trim()
				const companyWebsite = enrichedData?.company?.website
					?.toLowerCase()
					?.trim()
				const companyLinkedinUrl = (
					enrichment?.linkedinProfileUrl || enrichedData?.company?.linkedinUrl
				)
					?.toLowerCase()
					?.trim()
				const companyLogoUrl = enrichedData?.company?.logo
					?.toLowerCase()
					?.trim()
				const companyEmailDomain = enrichedData?.company?.emailDomain
					?.toLowerCase()
					?.trim()
				const companySize = enrichedData?.company?.size
				const email =
					enrichment?.email || enrichedData?.emails?.[0]?.email || fields?.email
				const role =
					enrichment?.companyPosition ||
					enrichedData?.role ||
					fields?.companyPosition
				const linkedinUrls = enrichedData?.linkedinUrls?.values()
				const linkedinProfileUrl = linkedinUrls?.next()?.value
				const phoneNumber = enrichment?.phone || enrichedData?.phoneNumbers?.[0]
				const photoUrl = enrichedData?.photoUrls?.[0]
				const company = companyName
					? await tx.company.upsert({
							where: {name: companyName},
							create: {
								name: companyName,
								domain: companyDomain,
								websiteUrl: companyWebsite,
								linkedinUrl: companyLinkedinUrl,
								logoUrl: companyLogoUrl,
								emailDomain: companyEmailDomain,
								size: companySize,
							},
							update: {
								domain: companyDomain,
								websiteUrl: companyWebsite,
								linkedinUrl: companyLinkedinUrl,
								logoUrl: companyLogoUrl,
								emailDomain: companyEmailDomain,
								size: companySize,
							},
							select: {
								id: true,
								name: true,
								domain: true,
								websiteUrl: true,
								linkedinUrl: true,
								logoUrl: true,
								emailDomain: true,
								size: true,
							},
						})
					: null

				const existingContact = email
					? await tx.contact.findUnique({
							where: {
								clientId_email: {
									clientId,
									email,
								},
							},
							select: {
								id: true,
								firstName: true,
								lastName: true,
								company: {
									select: {
										id: true,
									},
								},
								owner: {
									select: {
										id: true,
									},
								},
								image: {
									select: {
										id: true,
										cloudflareId: true,
									},
								},
								linkedinProfileUrl: true,
								phone: true,
								companyPosition: true,
							},
						})
					: null

				const contact = email
					? await tx.contact.upsert({
							where: {
								clientId_email: {
									clientId,
									email,
								},
							},
							create: {
								firstName: firstName!,
								lastName: lastName!,
								email,
								client: {connect: {id: clientId}},
								owner: {connect: {id: userId}},
								company: {connect: {id: company?.id}},
							},
							update: {
								firstName: existingContact?.firstName || firstName!,
								lastName: existingContact?.lastName || lastName!,
								...(existingContact?.company?.id
									? {}
									: {company: {connect: {id: company?.id}}}),
								...(existingContact?.owner?.id
									? {}
									: {owner: {connect: {id: userId}}}),
								linkedinProfileUrl:
									existingContact?.linkedinProfileUrl || linkedinProfileUrl,
								phone: existingContact?.phone || phoneNumber,
								companyPosition: existingContact?.companyPosition || role,
							},
						})
					: null

				const guest =
					contact?.id && enrichment?.id
						? await tx.guest.upsert({
								where: {
									eventId_contactId: {
										eventId: enrichment.eventId,
										contactId: contact.id,
									},
								},
								create: {
									eventId: enrichment.eventId,
									contactId: contact.id,
									notes: enrichment.notes,
								},
								update: {},
								select: {
									id: true,
								},
							})
						: null

				if (guest?.id && enrichment?.id) {
					await tx.guestScan.update({
						where: {
							enrichmentId: enrichment.id,
						},
						data: {
							guestId: guest.id,
							scannedAt: new Date(),
						},
					})
				}

				if (photoUrl && contact) {
					logger.info('Uploading contact photo from enrichment', {
						contactId: contact.id,
						hasExistingImage: !!existingContact?.image?.id,
					})

					const result = await uploadFromUrlToCloudflare(photoUrl)

					if (result.success && result.data.result) {
						const {id, uploaded, variants, filename, requireSignedURLs} =
							result.data.result

						// Store the old Cloudflare image ID for deletion after DB update
						const oldCloudflareId = existingContact?.image?.cloudflareId

						if (existingContact?.image?.id) {
							await tx.contactImage.delete({
								where: {id: existingContact.image.id},
							})
						}
						await tx.contactImage.create({
							data: {
								filename,
								cloudflareId: id,
								uploadedAt: uploaded ? new Date(uploaded) : new Date(),
								requiredSignedURLs: requireSignedURLs ?? false,
								contactId: contact.id,
								variants: {
									create: variants?.map(variant => ({url: variant})) ?? [],
								},
							},
							select: {
								id: true,
								filename: true,
								cloudflareId: true,
								variants: {
									select: {
										url: true,
									},
								},
							},
						})

						logger.info('Successfully uploaded contact photo', {
							contactId: contact.id,
							cloudflareId: id,
							oldCloudflareId,
						})

						// Delete old image from Cloudflare after we've updated the database
						if (oldCloudflareId) {
							try {
								await deleteFromCloudflare(oldCloudflareId)
								logger.info('Successfully deleted old Cloudflare image', {
									cloudflareId: oldCloudflareId,
								})
							} catch (error) {
								logger.error('Failed to delete old Cloudflare image', {
									error,
									cloudflareId: oldCloudflareId,
								})
								// Continue execution even if deletion fails
							}
						}
					} else {
						logger.warn('Failed to upload contact photo', {
							contactId: contact.id,
							error: result.data?.errors || 'Unknown error',
						})
					}
				}

				return {contact, company, guest}
			},
			{
				isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
				maxWait: 5_000,
				timeout: 15_000,
			},
		)
		const enrichedContact = contact?.id
			? await prisma.contact.findUnique({
					where: {
						id: contact.id,
					},
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
						phone: true,
						companyPosition: true,
						linkedinProfileUrl: true,
						company: {
							select: {
								id: true,
								name: true,
							},
						},
						image: {
							select: {
								id: true,
								variants: {
									select: {
										url: true,
									},
								},
							},
						},
					},
				})
			: null
		if (!enrichedContact) {
			logger.warn('Enriched contact not found', {contactId: contact?.id})
			return {
				status: 'error',
				message: 'Enriched contact not found',
			} as const
		}

		return {
			status: 'success',
			result: {
				contact: enrichedContact,
				company,
				guest,
				enrichedData,
			},
		} as const
	},
	onSuccess: async (payload, result) => {
		logger.info('Enrichment completed', {
			payload,
			result,
		})

		await prisma.enrichment.update({
			where: {id: payload.enrichmentId},
			data: {
				status:
					result.status === 'success'
						? EnrichmentStatus.COMPLETED
						: EnrichmentStatus.FAILED,
			},
		})
	},
	onFailure: async (payload, error, {ctx}) => {
		logger.error('Enrichment failed', {
			payload,
			error,
			ctx,
		})
		await prisma.enrichment.update({
			where: {id: payload.enrichmentId},
			data: {status: EnrichmentStatus.FAILED},
		})
	},
})
