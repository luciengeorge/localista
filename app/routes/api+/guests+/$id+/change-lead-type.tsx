import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {ContactLeadType} from '@prisma/client'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'

const ChangeLeadTypeSchema = z.object({
	leadType: z.nativeEnum(ContactLeadType),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {id} = params
		invariantResponse(id, 'Guest ID is required', {status: 400})

		const {
			client: {id: clientId},
		} = await requireUser(request)

		const guestContactId = (
			await prisma.guest.findUnique({
				where: {id, contact: {clientId}},
				select: {contactId: true},
			})
		)?.contactId
		invariantResponse(guestContactId, 'Guest not found', {status: 404})

		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {schema: ChangeLeadTypeSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: submission.status === 'error' ? 400 : 200,
				result: submission.reply(),
				toast: {
					description: 'Invalid lead type',
				},
			})
		}

		const {leadType} = submission.value

		if (guestContactId) {
			await prisma.contact.update({
				where: {id: guestContactId},
				data: {leadType},
			})
		}

		return await getData({
			status: 'success',
			toast: {description: 'Lead type updated'},
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				description: 'Something went while updating lead type',
			},
		})
	}
}
