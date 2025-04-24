import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {data} from 'react-router'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getData} from '~/utils/web-http/response.server'
import type {Route} from './+types/guestlistFields'

const ToggleFieldSchema = z.object({
	field: z.string(),
})

export async function action({request, params}: Route.ActionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)

		const {id: eventId} = params
		invariantResponse(eventId, 'Missing Event ID', {status: 400})

		const event = await prisma.event.findUnique({
			where: {id: eventId, clientId},
			select: {
				guestlistHiddenFields: true,
			},
		})
		invariantResponse(event, 'Event not found', {status: 404})

		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {schema: ToggleFieldSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {
					description: 'Error updating row visibility, invalid data',
				},
			})
		}

		const {field} = submission.value

		const hiddenFields = event.guestlistHiddenFields || []
		const updatedHiddenFields = hiddenFields.includes(field)
			? hiddenFields.filter(f => f !== field)
			: [...hiddenFields, field]

		await prisma.event.update({
			where: {id: eventId},
			data: {guestlistHiddenFields: {set: updatedHiddenFields}},
		})

		return data({
			status: 'success',
			result: submission.reply(),
			hiddenFields: updatedHiddenFields,
		})
	} catch (error) {
		console.error(error)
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
