import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const ToggleFieldSchema = z.object({
	field: z.string(),
})

export async function loader({params}: LoaderFunctionArgs) {
	try {
		const {id: eventId} = params
		invariantResponse(eventId, 'Missing Event ID', {status: 400})

		const event = await prisma.event.findUnique({
			where: {id: eventId},
			select: {
				guestlistHiddenFields: true,
			},
		})
		invariantResponse(event, 'Event not found', {status: 404})

		return await getData({
			status: 'success',
			hiddenFields: event.guestlistHiddenFields,
		} as const)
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

export async function action({request, params}: ActionFunctionArgs) {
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

		return await getData({
			status: 'success',
			result: submission.reply(),
			hiddenFields: updatedHiddenFields,
			toast: {
				description: 'Row visibility updated',
			},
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
