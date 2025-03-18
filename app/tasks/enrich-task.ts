import {schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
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
		fields: z.object({
			firstName: z.string().optional(),
			lastName: z.string().optional(),
			companyName: z.string().optional(),
			email: z.string().optional(),
		}),
		clientId: z.string(),
		userId: z.string(),
		contactId: z.string(),
		guestId: z.string(),
		eventId: z.string(),
		newRecord: z.boolean(),
	}),
	run: async input => {
		const {fields, clientId, userId, contactId, guestId, newRecord, eventId} =
			input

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
		const firstName = enrichedData?.firstName || fields?.firstName
		const lastName = enrichedData?.lastName || fields?.lastName
		const companyName = enrichedData?.companyName || fields?.companyName
		const email =
			enrichedData?.primaryEmail || enrichedData?.emails[0] || fields?.email
		const role = enrichedData?.role
		const linkedinProfileUrl =
			enrichedData?.primaryLinkedinUrl || enrichedData?.linkedinUrls[0]
		if (!firstName || !lastName || !enrichedData) {
			return {
				status: 'error',
				message: 'No information was found to create a contact',
				result: {
					firstName: enrichedData?.firstName || fields?.firstName,
					lastName: enrichedData?.lastName || fields?.lastName,
					companyName: enrichedData?.companyName || fields?.companyName,
				},
			} as const
		}

		const existingContact = await findExistingContact({
			clientId,
			contactId,
			email: enrichedData?.primaryEmail,
			select: {
				id: true,
				firstName: true,
				lastName: true,
				email: true,
				companyName: true,
				companyPosition: true,
				linkedinProfileUrl: true,
				image: {select: {id: true, cloudflareId: true}},
			},
		})

		const {contact, guest} = await prisma.$transaction(async tx => {
			// First check if there's an existing contact with the enriched email
			const emailContact = email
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
							email: true,
							companyName: true,
							companyPosition: true,
							linkedinProfileUrl: true,
							image: {
								select: {
									id: true,
									cloudflareId: true,
								},
							},
						},
					})
				: null

			// If we found a different contact with the same email, we need to merge
			if (emailContact && emailContact.id !== contactId) {
				// Check if this contact was just created from a scan
				if (newRecord) {
					// For new records, we can safely merge as the user hasn't had a chance to modify the data yet
					const updatedContact = await tx.contact.update({
						where: {
							id: emailContact.id,
						},
						data: {
							firstName: emailContact.firstName || firstName,
							lastName: emailContact.lastName || lastName,
							companyName: emailContact.companyName || companyName,
							companyPosition: emailContact.companyPosition || role,
							linkedinProfileUrl:
								emailContact.linkedinProfileUrl || linkedinProfileUrl,
						},
						select: {
							id: true,
							email: true,
							firstName: true,
							lastName: true,
							companyPosition: true,
							companyName: true,
							linkedinProfileUrl: true,
							ownerId: true,
							image: {
								select: {
									id: true,
									cloudflareId: true,
								},
							},
						},
					})

					// Find any existing guest for this contact in this event
					const existingGuest = await tx.guest.findUnique({
						where: {
							eventId_contactId: {
								eventId,
								contactId: emailContact.id,
							},
						},
						select: {
							id: true,
						},
					})

					if (existingGuest) {
						// Transfer all scans from the temporary guest to the existing guest
						await tx.guestScan.updateMany({
							where: {
								guestId,
							},
							data: {
								guestId: existingGuest.id,
							},
						})

						// Delete the temporary guest
						await tx.guest.delete({
							where: {
								id: guestId,
							},
						})
					} else {
						// Update the guest to point to the existing contact
						await tx.guest.update({
							where: {
								id: guestId,
							},
							data: {
								contactId: emailContact.id,
							},
						})
					}

					// Delete the temporary contact
					await tx.contact.delete({
						where: {
							id: contactId,
						},
					})

					const guest = await tx.guest.findUnique({
						where: {eventId_contactId: {eventId, contactId: updatedContact.id}},
						select: {id: true},
					})

					return {contact: updatedContact, guest}
				} else {
					// For existing records, we'll keep them separate as the user might have intentionally changed the email
					// Just update the current contact with enriched data if fields are empty
					const existingContact = await tx.contact.findUniqueOrThrow({
						where: {id: contactId},
						select: {
							id: true,
							firstName: true,
							lastName: true,
							companyName: true,
							companyPosition: true,
							linkedinProfileUrl: true,
						},
					})

					const contact = await tx.contact.update({
						where: {
							id: contactId,
						},
						data: {
							firstName: existingContact.firstName || firstName,
							lastName: existingContact.lastName || lastName,
							companyName: existingContact.companyName || companyName,
							companyPosition: existingContact.companyPosition || role,
							linkedinProfileUrl:
								existingContact.linkedinProfileUrl || linkedinProfileUrl,
						},
						select: {
							id: true,
							email: true,
							firstName: true,
							lastName: true,
							companyPosition: true,
							companyName: true,
							linkedinProfileUrl: true,
							ownerId: true,
							image: {
								select: {
									id: true,
									cloudflareId: true,
								},
							},
						},
					})

					const guest = await tx.guest.findUnique({
						where: {eventId_contactId: {eventId, contactId: contact.id}},
						select: {id: true},
					})

					return {contact, guest}
				}
			}

			// If no email match or same contact, proceed with normal update
			const contact = await upsertContact({
				tx,
				clientId,
				existingContact,
				email,
				create: {
					client: {connect: {id: clientId}},
					firstName,
					lastName,
					email,
					companyName,
					companyPosition: role,
					linkedinProfileUrl,
					owner: {connect: {id: userId}},
				},
				update: {
					firstName: existingContact?.firstName || firstName,
					lastName: existingContact?.lastName || lastName,
					email: existingContact?.email || email,
					companyName: existingContact?.companyName || companyName,
					companyPosition: existingContact?.companyPosition || role,
					linkedinProfileUrl:
						existingContact?.linkedinProfileUrl || linkedinProfileUrl,
				},
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
					companyPosition: true,
					companyName: true,
					linkedinProfileUrl: true,
					ownerId: true,
					image: {
						select: {
							id: true,
							cloudflareId: true,
						},
					},
				},
			})

			if (!contact.ownerId) {
				await tx.contact.update({
					where: {id: contact.id},
					data: {ownerId: userId},
				})
			}

			// Handle guest merging for non-email-match case
			const existingGuest = await tx.guest.findUnique({
				where: {
					eventId_contactId: {
						eventId,
						contactId: contact.id,
					},
				},
				select: {
					id: true,
				},
			})

			if (existingGuest && existingGuest.id !== guestId) {
				// Transfer scans to the existing guest
				await tx.guestScan.updateMany({
					where: {
						guestId,
					},
					data: {
						guestId: existingGuest.id,
					},
				})

				// Delete the duplicate guest
				await tx.guest.delete({
					where: {
						id: guestId,
					},
				})
			} else if (!existingGuest) {
				await tx.guest.update({
					where: {
						id: guestId,
					},
					data: {
						contactId: contact.id,
					},
				})
			}

			// Handle image upload as before
			if (enrichedData?.photoUrl && (await imageValid(enrichedData.photoUrl))) {
				const result = await uploadFromUrlToCloudflare(enrichedData.photoUrl)

				if (result.success && result.data.result) {
					const {id, uploaded, variants, filename, requireSignedURLs} =
						result.data.result
					if (contact.image?.id) {
						await tx.contactImage.delete({
							where: {id: contact.image.id},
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
					})
				}
			}

			const guest = await tx.guest.findUnique({
				where: {eventId_contactId: {eventId, contactId: contact.id}},
				select: {id: true},
			})

			return {contact, guest}
		})

		if (contact?.image) {
			await deleteCloudflareImageTask.trigger({
				cloudflareImageId: contact.image.cloudflareId,
			})
		}

		return {
			status: 'success',
			result: {
				contact,
				guest,
				enrichedData,
			},
		} as const
	},
})
