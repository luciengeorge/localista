import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {deleteCloudflareImageTask} from '~/tasks/delete_cloudflare_image_task'
import {REQUEST as extractEnrichementPreReqsFromText} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {uploadFromUrlToCloudflare} from '~/utils/cloudflare.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {ApolloClient} from '~/utils/enrichment/apollo.server'
import {ContactOutClient} from '~/utils/enrichment/contactout.server'
import {isEnoughData} from '~/utils/enrichment/helpers.server'
import {PeopleDataLabsClient} from '~/utils/enrichment/people-data-labs.server'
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
		const enrichmentData = await extractEnrichementPreReqsFromText(text)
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

		const apolloClient = new ApolloClient()
		const contactoutClient = new ContactOutClient()
		const apolloData = await apolloClient.enrichContact(enrichmentData)
		const contactoutData = apolloData?.linkedinUrl
			? await contactoutClient.enrichContactWithLinkedin(apolloData.linkedinUrl)
			: null
		const contactoutProfile = Array.isArray(contactoutData?.profile)
			? contactoutData?.profile[0]
			: contactoutData?.profile
		const peopleDataLabsClient = new PeopleDataLabsClient()
		const linkedinUrl = apolloData?.linkedinUrl || contactoutProfile?.url
		const peopleDataLabsData = linkedinUrl
			? await peopleDataLabsClient.enrichContact(linkedinUrl)
			: null
		const peopleDataLabsProfile = peopleDataLabsData?.data

		if (!apolloData && !contactoutData && !peopleDataLabsData) {
			throw new Error('Error enriching guest profile')
		}

		const aggregatedData = {
			firstName:
				peopleDataLabsProfile?.first_name ||
				contactoutProfile?.full_name.split(' ')[0] ||
				apolloData?.firstName,
			lastName:
				peopleDataLabsProfile?.last_name ||
				contactoutProfile?.full_name.split(' ')[1] ||
				apolloData?.lastName,
			email:
				peopleDataLabsProfile?.work_email ||
				peopleDataLabsProfile?.emails.find(
					email => email.type === 'professional',
				)?.address ||
				peopleDataLabsProfile?.emails.find(email => email.type === 'personal')
					?.address ||
				contactoutProfile?.email?.[0] ||
				apolloData?.email,
			companyName:
				peopleDataLabsProfile?.job_company_name ||
				contactoutProfile?.company.name ||
				apolloData?.companyName,
			companyPosition:
				peopleDataLabsProfile?.job_title ||
				contactoutProfile?.headline ||
				apolloData?.companyRole,
			linkedinUrl:
				peopleDataLabsProfile?.linkedin_url ||
				apolloData?.linkedinUrl ||
				contactoutProfile?.url,
			imageUrl: contactoutProfile?.profile_picture_url || apolloData?.photoUrl,
		}

		if (!aggregatedData?.email) {
			const searchParams = new URLSearchParams({
				firstName: aggregatedData.firstName || '',
				lastName: aggregatedData.lastName || '',
				companyName: aggregatedData.companyName || '',
				companyPosition: aggregatedData.companyPosition || '',
				linkedinUrl: aggregatedData.linkedinUrl || '',
				imageUrl: aggregatedData.imageUrl || '',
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
			where: {clientId_email: {clientId, email: aggregatedData.email}},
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
		if (
			aggregatedData.imageUrl &&
			(await imageValid(aggregatedData.imageUrl))
		) {
			const result = await uploadFromUrlToCloudflare(aggregatedData.imageUrl)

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
				firstName: aggregatedData.firstName || '',
				lastName: aggregatedData.lastName || '',
				email: aggregatedData.email,
				companyName: aggregatedData.companyName,
				companyPosition: aggregatedData.companyPosition,
				image: {
					create: prismaImageData,
				},
				ownerId: userId,
			},
			update: {
				firstName: aggregatedData.firstName,
				lastName: aggregatedData.lastName,
				email: aggregatedData.email,
				companyName: aggregatedData.companyName,
				companyPosition: aggregatedData.companyPosition,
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
