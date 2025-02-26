import {parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {REQUEST as extractEnrichementPreReqsFromText} from '~/utils/anthropic/requests/extract-enrichment-prereqs-from-text.server'
import {enrichPerson} from '~/utils/apollo/enrich-person'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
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

		const contact = await prisma.contact.upsert({
			where: {clientId_email: {clientId, email: enrichedData.person.email}},
			create: {
				clientId,
				firstName: enrichedData.person.first_name,
				lastName: enrichedData.person.last_name,
				email: enrichedData.person.email,
				companyName: enrichedData.person.organization.name,
				companyPosition: enrichedData.person.title,
			},
			update: {
				firstName: enrichedData.person.first_name,
				lastName: enrichedData.person.last_name,
				email: enrichedData.person.email,
				companyName: enrichedData.person.organization.name,
				companyPosition: enrichedData.person.title,
			},
			select: {id: true},
		})

		const guest = await prisma.guest.create({
			data: {
				eventId,
				contactId: contact.id,
			},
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
