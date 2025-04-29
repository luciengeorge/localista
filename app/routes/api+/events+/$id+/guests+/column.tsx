import {data, type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {prisma} from '~/utils/data/db.server'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {getData} from '~/utils/web-http/response.server'

const ColumnOrderSchema = z.object({
	value: z.array(z.string()),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)

		const {id: eventId} = params
		invariantResponse(eventId, 'Missing Event ID', {status: 400})

		const event = await prisma.event.findUnique({
			where: {id: eventId, clientId},
		})


		invariantResponse(event, 'Event not found', {status: 404})

		const formData = await request.formData()
		const submission = parseWithZod(formData, {schema: ColumnOrderSchema})
		
		if (submission.status !== 'success') {
			return getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
			})
		}

		const valueAsArray = submission.value.value[0].split(',')

		const newColumnsOrder = await prisma.event.update({
			where: {
				id: eventId,
				clientId,
			},
			data: {
				guestListColumnsOrder: valueAsArray,
			},
			select: {
				guestListColumnsOrder: true,
			},
		})


		return {status: 'success', value: newColumnsOrder} as const;
	} catch (error: Error | Response | unknown) {
		if (error instanceof Response) {
			return data({status: 'error', message: error.statusText} as const, {
				status: error.status,
			})
		}

		if (error instanceof Error) {
			return data(
				{
					status: 'error',
					message:
						process.env.NODE_ENV === 'development'
							? error.message
							: 'Server error',
				} as const,
				{status: 500},
			)
		}

		setAppsignalError(error)
		return data({status: 'error', message: 'Server error'} as const, {
			status: 500,
		})
	}
}
