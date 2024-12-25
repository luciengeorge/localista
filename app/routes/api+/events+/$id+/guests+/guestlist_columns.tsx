import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const ToggleColumnSchema = z.object({
	column: z.string(),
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

export async function action({request}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)

		const {id: eventId} = await request.json()
		invariantResponse(eventId, 'Missing Event ID', {status: 400})

		const event = await prisma.event.findUnique({
			where: {id: eventId, clientId},
			select: {
				guestlistHiddenFields: true,
			},
		})
		invariantResponse(event, 'Event not found', {status: 404})

		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {schema: ToggleColumnSchema})

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				result: submission.reply(),
				toast: {
					description: 'Error updating column visibility, invalid data',
				},
			})
		}

		const {column} = submission.value

		const hiddenFields = event.guestlistHiddenFields || []
		const updatedHiddenFields = hiddenFields.includes(column)
			? hiddenFields.filter(field => field !== column)
			: [...hiddenFields, column]

		await prisma.event.update({
			where: {id: eventId},
			data: {guestlistHiddenFields: updatedHiddenFields},
		})

		return await getData({
			status: 'success',
			result: submission.reply(),
			hiddenFields: updatedHiddenFields,
			toast: {
				description: 'Column visibility updated',
			},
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
