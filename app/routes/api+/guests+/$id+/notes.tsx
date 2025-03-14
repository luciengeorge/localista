import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'

const UpdateGuestNoteSchema = z.object({
	body: z.string().optional(),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)
		const {id} = params
		invariantResponse(id, 'Missing Guest ID', {status: 400})

		const guest = await prisma.guest.findUnique({
			where: {id, contact: {clientId}},
			select: {id: true},
		})
		invariantResponse(guest, 'Guest not found', {status: 404})

		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {schema: UpdateGuestNoteSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {
					description: 'Invalid data',
				},
			})
		}

		const {body} = submission.value

		await prisma.guest.update({where: {id}, data: {notes: body ?? ''}})

		return await getData({
			status: 'success',
			result: submission.reply(),
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				title: 'Something went wrong',
				description: 'Something went wrong while handling your request',
			},
		})
	}
}
