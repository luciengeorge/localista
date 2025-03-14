import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'

const GuestRatingSchema = z.object({
	rating: z.coerce
		.number()
		.transform(val => {
			const numRating = Number(val)
			return isNaN(numRating)
				? null
				: Math.min(Math.max(Math.round(numRating), 0), 5)
		})
		.refine(val => val !== null, {message: 'Invalid rating'}),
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
		const submission = parseWithZod(formData, {schema: GuestRatingSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: submission.status === 'error' ? 400 : 200,
				result: submission.reply(),
				toast: {
					description: 'Invalid rating',
				},
			})
		}

		const {rating} = submission.value
		await prisma.guest.update({
			where: {id},
			data: {
				rating,
			},
		})

		return await getData({
			status: 'success',
			toast: {description: 'Lead Score updated'},
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				description: 'Something went while updating Lead Score',
			},
		})
	}
}
