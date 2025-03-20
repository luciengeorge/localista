import {logger, schemaTask} from '@trigger.dev/sdk/v3'
import {z} from 'zod'
import {
	findExistingContact,
	upsertContact,
} from '~/utils/contacts/contacts.server'
import {prisma} from '~/utils/data/db.server'
import {isEnoughData} from '~/utils/enrichment/helpers.server'
import {enrich} from '~/utils/enrichment/pipeline.server'
import {imageValid} from '~/utils/media/media'
import {
	deleteFromCloudflare,
	uploadFromUrlToCloudflare,
} from '~/utils/providers/cloudflare.server'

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
	run: async ({
		fields,
		clientId,
		userId,
		contactId,
		guestId,
		newRecord,
		eventId,
	}) => {
		logger.info('Starting enrichment process', {
			contactId,
			guestId,
			eventId,
			newRecord,
			inputFields: fields,
		})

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
				},
			} as const
		}

		// Run enrichment first to get the data
		logger.info('Running enrichment', {fields})
		const enrichedData = await enrich(fields)
		logger.info('Enrichment completed', {
			success: !!enrichedData,
			hasEmail: !!enrichedData?.primaryEmail,
			hasPhoto: !!enrichedData?.photoUrl,
		})

		// Now get current contact state to detect user changes
		const currentContactState = await prisma.contact.findUnique({
			where: {id: contactId},
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				companyPosition: true,
				company: {
					select: {
						name: true,
					},
				},
				phone: true,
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

		if (!currentContactState) {
			logger.warn('Contact no longer exists', {contactId})
			return {
				status: 'error',
				message: 'Contact no longer exists',
				result: {
					firstName: enrichedData?.firstName || fields?.firstName,
					lastName: enrichedData?.lastName || fields?.lastName,
					companyName: enrichedData?.companyName || fields?.companyName,
				},
			} as const
		}

		const firstName = enrichedData?.firstName || fields?.firstName
		const lastName = enrichedData?.lastName || fields?.lastName
		const companyName = enrichedData?.companyName || fields?.companyName
		const companyDomain = enrichedData?.companyDomain
		const companyWebsite = enrichedData?.companyWebsite
		const email =
			enrichedData?.primaryEmail || enrichedData?.emails?.[0] || fields?.email
		const role = enrichedData?.role
		const linkedinProfileUrl =
			enrichedData?.primaryLinkedinUrl || enrichedData?.linkedinUrls?.[0]
		const phoneNumber =
			enrichedData?.primaryPhoneNumber || enrichedData?.phoneNumbers?.[0]

		// Record if the user has already modified the contact
		const hasUserModifiedContact =
			!newRecord ||
			(currentContactState.email && currentContactState.email !== fields.email)

		logger.info('Contact state check', {
			hasUserModifiedContact,
			currentEmail: currentContactState.email,
			originalEmail: fields.email,
			enrichedEmail: email,
		})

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
					firstName: enrichedData?.firstName || fields?.firstName,
					lastName: enrichedData?.lastName || fields?.lastName,
					companyName: enrichedData?.companyName || fields?.companyName,
				},
			} as const
		}

		const existingContact = await findExistingContact({
			clientId,
			contactId,
			email: enrichedData?.primaryEmail || enrichedData?.emails?.[0],
			select: {
				id: true,
				firstName: true,
				lastName: true,
				email: true,
				companyPosition: true,
				company: {
					select: {
						name: true,
					},
				},
				linkedinProfileUrl: true,
				image: {select: {id: true, cloudflareId: true}},
			},
		})

		if (existingContact) {
			logger.info('Found existing contact with the same email', {
				existingContactId: existingContact.id,
				email: existingContact.email,
			})
		}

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
							companyPosition: true,
							company: {
								select: {
									name: true,
								},
							},
							phone: true,
							linkedinProfileUrl: true,
							image: {
								select: {
									id: true,
									cloudflareId: true,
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

			if (emailContact) {
				logger.info('Found contact with enriched email', {
					emailContactId: emailContact.id,
					email,
					isMatch: emailContact.id === contactId,
				})
			} else {
				logger.info('No contact found with enriched email', {email})
			}

			// If user has modified the contact's email field, prioritize their change
			if (hasUserModifiedContact && currentContactState.email) {
				logger.info('User has modified contact, prioritizing user changes', {
					currentEmail: currentContactState.email,
				})

				// Just update current contact with enriched data for empty fields
				const updatedContact = await tx.contact.update({
					where: {id: contactId},
					data: {
						firstName: currentContactState.firstName || firstName,
						lastName: currentContactState.lastName || lastName,
						...(currentContactState.company?.name || !companyName
							? {}
							: {
									company: {
										connectOrCreate: {
											where: {name: companyName},
											create: {
												name: companyName,
												domain: companyDomain,
												websiteUrl: companyWebsite,
											},
										},
									},
								}),
						companyPosition: currentContactState.companyPosition || role,
						linkedinProfileUrl:
							currentContactState.linkedinProfileUrl || linkedinProfileUrl,
						phone: currentContactState.phone || phoneNumber,
					},
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
						companyPosition: true,
						company: {
							select: {
								name: true,
							},
						},
						phone: true,
						linkedinProfileUrl: true,
						ownerId: true,
						image: {
							select: {
								id: true,
								cloudflareId: true,
								variants: {
									select: {
										url: true,
									},
								},
							},
						},
					},
				})

				// Keep the guest as is - user might have edited it
				const guest = await tx.guest.findUnique({
					where: {id: guestId},
					select: {id: true},
				})

				logger.info('Updated contact with user changes preserved', {
					contactId: updatedContact.id,
					guestId: guest?.id,
				})

				return {contact: updatedContact, guest}
			}

			// If we found a different contact with the same email, we need to merge
			if (emailContact && emailContact.id !== contactId) {
				logger.info('Merging contacts due to email match', {
					sourceContactId: contactId,
					targetContactId: emailContact.id,
				})

				// For new records or unmodified contacts, we can merge
				const updatedContact = await tx.contact.update({
					where: {
						id: emailContact.id,
					},
					data: {
						firstName: emailContact.firstName || firstName,
						lastName: emailContact.lastName || lastName,
						...(emailContact.company?.name || !companyName
							? {}
							: {
									company: {
										connectOrCreate: {
											where: {name: companyName},
											create: {
												name: companyName,
												domain: companyDomain,
												websiteUrl: companyWebsite,
											},
										},
									},
								}),
						companyPosition: emailContact.companyPosition || role,
						linkedinProfileUrl:
							emailContact.linkedinProfileUrl || linkedinProfileUrl,
						phone: emailContact.phone || phoneNumber,
					},
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
						companyPosition: true,
						company: {
							select: {
								name: true,
							},
						},
						phone: true,
						linkedinProfileUrl: true,
						ownerId: true,
						image: {
							select: {
								id: true,
								cloudflareId: true,
								variants: {
									select: {
										url: true,
									},
								},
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
					logger.info('Found existing guest for contact in this event', {
						existingGuestId: existingGuest.id,
						contactId: emailContact.id,
						eventId,
					})

					// Transfer all scans from the temporary guest to the existing guest
					await tx.guestScan.updateMany({
						where: {
							guestId,
						},
						data: {
							guestId: existingGuest.id,
						},
					})

					logger.info('Transferred guest scans and deleting temporary guest', {
						fromGuestId: guestId,
						toGuestId: existingGuest.id,
					})

					// Delete the temporary guest
					await tx.guest.delete({
						where: {
							id: guestId,
						},
					})
				} else {
					logger.info('No existing guest found, updating guest reference', {
						guestId,
						newContactId: emailContact.id,
					})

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

				logger.info('Deleting temporary contact after merge', {
					contactId,
				})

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

				logger.info('Contact merge completed', {
					contactId: updatedContact.id,
					guestId: guest?.id,
				})

				return {contact: updatedContact, guest}
			}

			// If no email match or same contact, proceed with normal update
			logger.info('No email match or same contact, proceeding with update', {
				contactId,
			})

			// Get the latest contact state again to ensure we're working with current data
			const latestContactState = await tx.contact.findUnique({
				where: {id: contactId},
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true,
					companyPosition: true,
					company: {
						select: {
							name: true,
						},
					},
					linkedinProfileUrl: true,
					phone: true,
				},
			})

			logger.info('Latest contact state before update', {
				contactId: latestContactState?.id,
				email: latestContactState?.email,
			})

			const contact = await upsertContact({
				tx,
				clientId,
				existingContact,
				email: latestContactState?.email || email, // Prioritize user's email if changed
				create: {
					client: {connect: {id: clientId}},
					firstName,
					lastName,
					email,
					...(companyName
						? {
								company: {
									connectOrCreate: {
										where: {name: companyName},
										create: {
											name: companyName,
											domain: enrichedData?.companyDomain || undefined,
											websiteUrl: enrichedData?.companyWebsite || undefined,
											linkedinUrl:
												enrichedData?.companyLinkedinUrl || undefined,
											logoUrl: enrichedData?.companyLogoUrl || undefined,
											emailDomain:
												enrichedData?.companyEmailDomain || undefined,
										},
									},
								},
							}
						: {companyName}),
					companyPosition: role,
					linkedinProfileUrl,
					phone: phoneNumber,
					owner: {connect: {id: userId}},
				},
				update: {
					firstName: latestContactState?.firstName || firstName,
					lastName: latestContactState?.lastName || lastName,
					// If contact has an email, keep it (user may have entered it)
					email: latestContactState?.email || email,
					phone: latestContactState?.phone || phoneNumber,
					...(latestContactState?.company?.name || !companyName
						? {}
						: {
								company: {
									connectOrCreate: {
										where: {name: companyName},
										create: {
											name: companyName,
											domain: enrichedData?.companyDomain || undefined,
											websiteUrl: enrichedData?.companyWebsite || undefined,
											linkedinUrl:
												enrichedData?.companyLinkedinUrl || undefined,
											logoUrl: enrichedData?.companyLogoUrl || undefined,
											emailDomain:
												enrichedData?.companyEmailDomain || undefined,
										},
									},
								},
							}),
					companyPosition: latestContactState?.companyPosition || role,
					linkedinProfileUrl:
						latestContactState?.linkedinProfileUrl || linkedinProfileUrl,
				},
				select: {
					id: true,
					email: true,
					firstName: true,
					lastName: true,
					companyPosition: true,
					company: {
						select: {
							name: true,
						},
					},
					phone: true,
					linkedinProfileUrl: true,
					ownerId: true,
					image: {
						select: {
							id: true,
							cloudflareId: true,
							variants: {
								select: {
									url: true,
								},
							},
						},
					},
				},
			})

			logger.info('Contact updated', {
				contactId: contact.id,
				email: contact.email,
			})

			if (!contact.ownerId) {
				await tx.contact.update({
					where: {id: contact.id},
					data: {ownerId: userId},
				})
				logger.info('Updated contact owner', {
					contactId: contact.id,
					ownerId: userId,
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
				logger.info('Found existing guest for same contact and event', {
					existingGuestId: existingGuest.id,
					currentGuestId: guestId,
				})

				// Transfer scans to the existing guest
				await tx.guestScan.updateMany({
					where: {
						guestId,
					},
					data: {
						guestId: existingGuest.id,
					},
				})

				logger.info('Transferred scans and deleting duplicate guest', {
					fromGuestId: guestId,
					toGuestId: existingGuest.id,
				})

				// Delete the duplicate guest
				await tx.guest.delete({
					where: {
						id: guestId,
					},
				})
			} else if (!existingGuest) {
				logger.info('Updating guest to point to contact', {
					guestId,
					contactId: contact.id,
				})

				await tx.guest.update({
					where: {
						id: guestId,
					},
					data: {
						contactId: contact.id,
					},
				})
			}

			// Handle image upload
			if (enrichedData?.photoUrl && (await imageValid(enrichedData.photoUrl))) {
				logger.info('Uploading contact photo from enrichment', {
					contactId: contact.id,
					hasExistingImage: !!contact.image,
				})

				const result = await uploadFromUrlToCloudflare(enrichedData.photoUrl)

				if (result.success && result.data.result) {
					const {id, uploaded, variants, filename, requireSignedURLs} =
						result.data.result

					// Store the old Cloudflare image ID for deletion after DB update
					const oldCloudflareId = contact.image?.cloudflareId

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

			const guest = await tx.guest.findUnique({
				where: {eventId_contactId: {eventId, contactId: contact.id}},
				select: {id: true},
			})

			logger.info('Finishing transaction with final contact and guest', {
				contactId: contact.id,
				guestId: guest?.id,
				email: contact.email,
			})

			return {contact, guest}
		})

		logger.info('Enrichment completed successfully', {
			contactId: contact.id,
			guestId: guest?.id,
			hasPhoto: !!enrichedData.photoUrl,
		})

		logger.info('Enriched company data', {
			companyName: contact?.company?.name || null,
			companyDomain: enrichedData?.companyDomain || null,
			companyWebsite: enrichedData?.companyWebsite || null,
			companyLinkedinUrl: enrichedData?.companyLinkedinUrl || null,
			companyLogoUrl: enrichedData?.companyLogoUrl || null,
			companyEmailDomain: enrichedData?.companyEmailDomain || null,
		})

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
