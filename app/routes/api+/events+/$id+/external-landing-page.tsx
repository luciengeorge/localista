import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {formatLink} from '~/utils/link'
import {getData} from '~/utils/response.server'

const UpdateExternalLandingPageSchema = z.object({
	externalLandingPageUrl: z
		.string()
		.optional()
		.transform(v => (v ? formatLink(v) : null)),
	hideInternalLandingPage: z
		.string()
		.optional()
		.transform(v => v === 'on'),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const eventId = params.id
		invariantResponse(eventId, 'Event ID Required', {status: 400})

		const formData = await validatePostRequest(request)
		console.log({formData})
		const {
			client: {id: clientId},
		} = await requireUser(request)

		const event = prisma.event.findFirst({
			where: {
				id: eventId,
				clientId,
			},
			select: {
				id: true,
			},
		})

		if (!event) {
			return await getData({
				status: 'error',
				result: 'Event not found',
				toast: {description: 'Event not found'},
			})
		}

		const submission = parseWithZod(formData, {
			schema: UpdateExternalLandingPageSchema,
		})

		if (submission.status !== 'success') {
			console.log(JSON.stringify(submission.reply()))
			return await getData({
				status: 'error',
				statusCode: submission.status === 'error' ? 400 : 200,
				result: submission.reply(),
			})
		}

		const data = submission.value

		await prisma.event.update({
			where: {id: eventId},
			data,
		})

		return await getData({
			status: 'success',
			result: submission.reply(),
			toast: {
				description: 'Event landing page config updated.',
			},
		})
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				title: 'Something went wrong',
				description: 'Could not update landing page config.',
			},
		})
	}
}
