import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {GuestLeadType} from '@prisma/client'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const ChangeLeadTypeSchema = z.object({
	leadType: z.nativeEnum(GuestLeadType),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {id} = params
		invariantResponse(id, 'Guest ID is required', {status: 400})

		const {
			client: {id: clientId},
		} = await requireUser(request)

		const guest = await prisma.guest.findUnique({
			where: {id, contact: {clientId}},
			select: {
				id: true,
			},
		})
		invariantResponse(guest, 'Guest not found', {status: 404})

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
		await prisma.guest.update({
			where: {id},
			data: {
				leadType,
			},
		})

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
