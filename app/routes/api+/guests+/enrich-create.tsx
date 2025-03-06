import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {REQUEST as extractEnrichementPreReqsFromText} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {enrichPerson} from '~/utils/apollo/enrich-person'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

export const EnrichCreateSchema = z.object({
	text: z.string(),
	eventId: z.string(),
})

export async function action({request}: ActionFunctionArgs) {
	try {
		const {
			user: {id: userId},
			client: {id: clientId},
		} = await requireUser(request)
		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {schema: EnrichCreateSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				result: submission.reply(),
				toast: {
					description: `Error enriching guest profile`,
				},
			})
		}

		const {text, eventId} = submission.value
		const enrichmentData = await extractEnrichementPreReqsFromText(text)
		if (!enrichmentData)
			throw new Error('Error extracting enrichment pre reqs from text')

		const enrichedData = await enrichPerson(enrichmentData)
		if (!enrichedData) throw new Error('Error enriching guest profile')

		if (!enrichedData.person.email) {
			const searchParams = new URLSearchParams({
				firstName: enrichedData.person.first_name || '',
				lastName: enrichedData.person.last_name || '',
				title: enrichedData.person.title || '',
				companyName: enrichedData.person.organization?.name || '',
				companyPosition: enrichedData.person.title || '',
				linkedinUrl: enrichedData.person.linkedin_url || '',
				imageUrl: enrichedData.person.photo_url || '',
			})

			return await getData({
				status: 'error',
				statusCode: 404,
				toast: {
					description: `No email found for this person. Please add manually.`,
				},
				redirectTo: `/events/${eventId}/guests/new?${searchParams.toString()}`,
			})
		}

		const existingContact = await prisma.contact.findUnique({
			where: {clientId_email: {clientId, email: enrichedData.person.email}},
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
		if (enrichedData.person.photo_url) {
			const result = await uploadFromUrlToCloudflare(
				enrichedData.person.photo_url,
			)

			if (!result.success || !result.data.result) {
				throw new Error('Error uploading image to cloudflare')
			}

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

		const contact = await prisma.contact.upsert({
			where: {id: existingContactId ?? '_new_contact_'},
			create: {
				clientId,
				firstName: enrichedData.person.first_name,
				lastName: enrichedData.person.last_name,
				email: enrichedData.person.email,
				companyName: enrichedData.person.organization.name,
				companyPosition: enrichedData.person.title,
				image: {
					create: prismaImageData,
				},
				ownerId: userId,
			},
			update: {
				firstName: enrichedData.person.first_name,
				lastName: enrichedData.person.last_name,
				email: enrichedData.person.email,
				companyName: enrichedData.person.organization.name,
				companyPosition: enrichedData.person.title,
				image: {
					...(existingContactImage?.id
						? {delete: {id: existingContactImage.id}}
						: {}),
					create: prismaImageData,
				},
			},
			select: {id: true},
		})

		const guest = await prisma.guest.upsert({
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

		return await getData({
			status: 'success',
			result: submission.reply(),
			guestId: guest.id,
		})
	} catch (error) {
		console.error(error)
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				description: `Error enriching guest profile`,
			},
		})
	}
}
