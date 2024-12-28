import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getData} from '~/utils/response.server'

const MiniGuestFormSubmitSchema = z.object({
	name: z.string(),
	value: z.string(),
	guestId: z.string(),
	custom: z.string().transform(val => val === 'on'),
})

export async function action({request, params}: ActionFunctionArgs) {
	try {
		const {
			client: {id: clientId},
		} = await requireUser(request)
		const formId = params.id
		invariantResponse(formId, 'Mini Form ID missing', {status: 400})

		const miniGuestForm = await prisma.miniGuestForm.findUnique({
			where: {id: formId, event: {clientId}},
		})
		invariantResponse(miniGuestForm, 'Mini Form not found', {status: 404})

		const formData = await validatePostRequest(request)
		const submission = parseWithZod(formData, {
			schema: MiniGuestFormSubmitSchema,
		})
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

		const {custom, name, value, guestId} = submission.value

		const contactId = (
			await prisma.guest.findUnique({
				where: {id: guestId},
				select: {contactId: true},
			})
		)?.contactId
		invariantResponse(contactId, 'Contact not found', {status: 404})

		if (custom) {
			// TODO
		} else {
			await prisma.contact.update({
				where: {id: contactId},
				data: {
					[name]: value,
				},
			})
		}

		return await getData({
			status: 'success',
			toast: {
				description: 'Contact Updated',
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
