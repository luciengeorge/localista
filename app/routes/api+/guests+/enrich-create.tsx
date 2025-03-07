import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {extractEnrichmentFromTextWithOpenai} from '~/utils/ai-sdk/openai.server'
import {
	request as extractEnrichementPreReqsFromText,
	type JsonSchema,
} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {sendAppsignalError, setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {isEnoughData} from '~/utils/enrichment/helpers.server'
import {enrich} from '~/utils/enrichment/pipeline.server'
import {validatePostRequest} from '~/utils/forms.server'
import {imageValid} from '~/utils/image.server'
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
			const searchParams = new URLSearchParams({
				firstName: enrichmentData?.firstName || '',
				lastName: enrichmentData?.lastName || '',
				companyName: enrichmentData?.companyName || '',
			})
			throw await redirectWithToast(
				`/events/${eventId}/guests/new?${searchParams.toString()}`,
				{
					title: 'Not enough data',
					description:
						"We couldn't find enough data to enrich the guest profile. Please add the missing data manually.",
					status: 'error',
				},
			)
		}

		const enrichedData = await enrich(enrichmentData)
		console.log(JSON.stringify(enrichedData, null, 2))

		if (!enrichedData?.primaryEmail) {
			const searchParams = new URLSearchParams({
				firstName: enrichedData?.firstName || '',
				lastName: enrichedData?.lastName || '',
				companyName: enrichedData?.companyName || '',
				companyPosition: enrichedData?.role || '',
				linkedinUrl: enrichedData?.primaryLinkedinUrl || '',
				imageUrl: enrichedData?.photoUrl || '',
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
